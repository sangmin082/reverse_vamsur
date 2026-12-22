import {
  ARENA, BALANCE, HeroDef, META, MetaId, MONSTERS, MonsterDef, MonsterId, SKILLS, SkillId, heroForStage, stageTuning,
} from '../config';

// 렌더링과 분리된 순수 시뮬레이션. 브라우저 없이 Node에서도 돌릴 수 있다(테스트, 밸런스 봇).

export interface Monster {
  def: MonsterDef;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  attackCd: number;
  bladeCd: number;
  /** 피격 직후 반짝임 표시용 타이머 */
  flash: number;
  /** 자폭해서 사라졌다 (경험치를 남기지 않는다) */
  exploded?: boolean;
}

export interface Shot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  life: number;
}

export interface Gem {
  x: number;
  y: number;
  xp: number;
}

export interface Hero {
  def: HeroDef;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  level: number;
  xp: number;
  xpNeed: number;
  dirX: number;
  dirY: number;
  boltDamage: number;
  boltCooldown: number;
  boltCount: number;
  boltTimer: number;
  auraLevel: number;
  blades: number;
  bladeAngle: number;
  flash: number;
  slowed: boolean;
}

export type HeroUpgradeId = 'boltDamage' | 'boltRate' | 'speed' | 'heal' | 'boltCount' | 'aura' | 'blade';

export type PactId =
  | 'moreBats' | 'bruteHp' | 'mageRate' | 'damage' | 'speed' | 'manaMax' | 'manaRegen'
  | 'soulHarvest' | 'manaFill' | 'blockRadius' | 'skillCooldown';

export type WorldEvent =
  | { type: 'levelup'; upgrade: HeroUpgradeId }
  | { type: 'death'; x: number; y: number; color: number }
  | { type: 'explode'; x: number; y: number }
  | { type: 'heroHit'; amount: number }
  | { type: 'summon'; x: number; y: number; id: MonsterId }
  | { type: 'skill'; id: SkillId }
  | { type: 'reject'; reason: 'mana' | 'tooClose' | 'cap' };

export type Result = 'playing' | 'win' | 'lose';

/** 영구 강화 레벨 */
export type MetaLevels = Record<MetaId, number>;
export const NO_META: MetaLevels = { startMana: 0, regen: 0, hp: 0, damage: 0, souls: 0 };

export interface WorldOptions {
  seed?: number;
  stage?: number;
  meta?: MetaLevels;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export class World {
  time = 0;
  duration = BALANCE.duration;
  extended = false;
  stage: number;
  mana: number;
  result: Result = 'playing';
  monsters: Monster[] = [];
  heroShots: Shot[] = [];
  enemyShots: Shot[] = [];
  gems: Gem[] = [];
  /** 렌더러가 읽고 비우는 일회성 이벤트 */
  events: WorldEvent[] = [];
  stats = { summoned: 0, lost: 0, damageDealt: 0 };
  hero: Hero;
  /** 고를 계약이 있으면 시뮬레이션이 멈춘다 */
  pendingPacts: PactId[] | null = null;
  pactsTaken: PactId[] = [];
  skills: Record<SkillId, { cooldown: number; active: number }> = {
    bind: { cooldown: 0, active: 0 },
    frenzy: { cooldown: 0, active: 0 },
  };
  /** 이번 판에서 계약으로 얻은 보정 */
  mods = {
    batsExtra: 0, bruteHp: 1, mageRate: 1, damage: 1, speed: 1, manaMax: 0, regen: 1,
    xpDeny: 0, blockRadius: 1, skillCooldown: 1,
  };
  private meta: MetaLevels;
  private nextPactAt = BALANCE.pactInterval;
  /** 이 스테이지의 영웅 보정 */
  readonly tune: ReturnType<typeof stageTuning>;
  private rnd: () => number;

  constructor(opts: WorldOptions = {}) {
    this.rnd = mulberry32(opts.seed ?? 1);
    this.stage = Math.max(1, opts.stage ?? 1);
    this.meta = opts.meta ?? NO_META;
    this.mana = Math.min(BALANCE.mana.max, BALANCE.mana.start + this.meta.startMana * META.startMana.per);

    const h = BALANCE.hero;
    const def = heroForStage(this.stage);
    const tune = (this.tune = stageTuning(this.stage));
    const hp = Math.round(h.hp * def.hpMult * tune.hp);
    this.hero = {
      def,
      x: ARENA.x + ARENA.w / 2,
      y: ARENA.y + ARENA.h / 2,
      hp,
      maxHp: hp,
      speed: h.speed * def.speedMult,
      level: 1,
      xp: 0,
      xpNeed: h.xpBase * tune.xpNeed,
      dirX: 0,
      dirY: 0,
      boltDamage: h.bolt.damage * tune.damage,
      boltCooldown: h.bolt.cooldown * def.boltCooldownMult,
      boltCount: def.startBolts,
      boltTimer: 0.5,
      auraLevel: def.startAura,
      blades: 0,
      bladeAngle: 0,
      flash: 0,
      slowed: false,
    };
  }

  get timeLeft() {
    return Math.max(0, this.duration - this.time);
  }

  get manaMax() {
    return BALANCE.mana.max + this.mods.manaMax;
  }

  get manaRegen() {
    const m = BALANCE.mana;
    const base = m.regen + (m.regenEnd - m.regen) * Math.min(1, this.time / BALANCE.duration);
    return base * this.tune.mana * this.mods.regen * (1 + this.meta.regen * META.regen.per);
  }

  get auraRadius() {
    const a = BALANCE.hero.aura;
    return this.hero.auraLevel > 0 ? a.baseRadius + a.radiusPerLevel * this.hero.auraLevel : 0;
  }

  get blockRadius() {
    return BALANCE.summonBlockRadius * this.mods.blockRadius;
  }

  private get monsterDamageMult() {
    return this.mods.damage * (1 + this.meta.damage * META.damage.per);
  }

  canSummonAt(x: number, y: number) {
    const dx = x - this.hero.x;
    const dy = y - this.hero.y;
    return dx * dx + dy * dy >= this.blockRadius ** 2;
  }

  summon(id: MonsterId, x: number, y: number): boolean {
    if (this.result !== 'playing' || this.pendingPacts) return false;
    const def = MONSTERS[id];
    const count = def.count + (id === 'bats' ? this.mods.batsExtra : 0);
    if (this.mana < def.cost) return this.reject('mana');
    if (this.monsters.length + count > BALANCE.monsterCap) return this.reject('cap');
    x = clamp(x, ARENA.x + def.radius, ARENA.x + ARENA.w - def.radius);
    y = clamp(y, ARENA.y + def.radius, ARENA.y + ARENA.h - def.radius);
    if (!this.canSummonAt(x, y)) return this.reject('tooClose');

    this.mana -= def.cost;
    const hp = def.hp * (1 + this.meta.hp * META.hp.per) * (id === 'brute' ? this.mods.bruteHp : 1);
    for (let i = 0; i < count; i++) {
      const spread = count > 1 ? 34 : 0;
      const a = this.rnd() * Math.PI * 2;
      const r = Math.sqrt(this.rnd()) * spread;
      this.monsters.push({
        def,
        x: clamp(x + Math.cos(a) * r, ARENA.x + def.radius, ARENA.x + ARENA.w - def.radius),
        y: clamp(y + Math.sin(a) * r, ARENA.y + def.radius, ARENA.y + ARENA.h - def.radius),
        hp,
        maxHp: hp,
        attackCd: 0.3,
        bladeCd: 0,
        flash: 0,
      });
    }
    this.stats.summoned += count;
    this.events.push({ type: 'summon', x, y, id });
    return true;
  }

  private reject(reason: 'mana' | 'tooClose' | 'cap') {
    this.events.push({ type: 'reject', reason });
    return false;
  }

  useSkill(id: SkillId): boolean {
    const s = this.skills[id];
    if (this.result !== 'playing' || this.pendingPacts || s.cooldown > 0) return false;
    s.cooldown = SKILLS[id].cooldown * this.mods.skillCooldown;
    s.active = SKILLS[id].duration;
    this.events.push({ type: 'skill', id });
    return true;
  }

  /** 시간이 다 되어 진 판을 이어 간다 (보상형 광고). 한 판에 한 번만. */
  extendTime(): boolean {
    if (this.result !== 'lose' || this.extended || this.hero.hp <= 0) return false;
    this.extended = true;
    this.duration += BALANCE.extension;
    this.result = 'playing';
    return true;
  }

  choosePact(id: PactId) {
    if (!this.pendingPacts || !this.pendingPacts.includes(id)) return;
    this.pendingPacts = null;
    this.pactsTaken.push(id);
    const m = this.mods;
    switch (id) {
      case 'moreBats': m.batsExtra += 2; break;
      case 'bruteHp': m.bruteHp *= 1.4; break;
      case 'mageRate': m.mageRate *= 1.3; break;
      case 'damage': m.damage *= 1.2; break;
      case 'speed': m.speed *= 1.12; break;
      case 'manaMax': m.manaMax += 2; break;
      case 'manaRegen': m.regen *= 1.2; break;
      case 'soulHarvest': m.xpDeny += 0.25; break;
      case 'manaFill': this.mana = this.manaMax; break;
      case 'blockRadius': m.blockRadius *= 0.8; break;
      case 'skillCooldown': m.skillCooldown *= 0.8; break;
    }
  }

  private offerPacts() {
    const pool: PactId[] = ['moreBats', 'bruteHp', 'mageRate', 'damage', 'speed', 'manaMax', 'manaRegen', 'manaFill', 'skillCooldown'];
    if (this.mods.xpDeny < 0.5) pool.push('soulHarvest');
    if (this.mods.blockRadius > 0.7) pool.push('blockRadius');
    const out: PactId[] = [];
    while (out.length < 3) {
      const i = Math.floor(this.rnd() * pool.length);
      out.push(pool.splice(i, 1)[0]);
    }
    this.pendingPacts = out;
  }

  step(dt: number) {
    if (this.result !== 'playing' || this.pendingPacts) return;
    this.time += dt;
    this.mana = Math.min(this.manaMax, this.mana + this.manaRegen * dt);
    for (const s of Object.values(this.skills)) {
      s.cooldown = Math.max(0, s.cooldown - dt);
      s.active = Math.max(0, s.active - dt);
    }

    this.moveHero(dt);
    this.heroAttack(dt);
    this.updateMonsters(dt);
    this.updateShots(dt);
    this.updateGems(dt);
    this.removeDead();

    if (this.hero.hp <= 0) {
      this.hero.hp = 0;
      this.result = 'win';
    } else if (this.time >= this.duration) {
      this.result = 'lose';
    } else if (this.time >= this.nextPactAt) {
      this.nextPactAt += BALANCE.pactInterval;
      this.offerPacts();
    }
  }

  // ── 영웅 AI: 위협에서 멀어지고, 안전하면 경험치를 주우러 간다 ──────────────
  private moveHero(dt: number) {
    const h = this.hero;
    let fx = 0;
    let fy = 0;
    let danger = 0;
    let slow = 1;

    for (const m of this.monsters) {
      const dx = h.x - m.x;
      const dy = h.y - m.y;
      const d = Math.hypot(dx, dy) || 1;
      if (m.def.slowAura) {
        if (d <= m.def.slowAura.radius) slow = Math.min(slow, m.def.slowAura.factor);
        // 토템의 영향권에서 벗어나려 한다
        if (d < m.def.slowAura.radius * 1.1) {
          const w = 0.5 * (1 - d / (m.def.slowAura.radius * 1.1));
          fx += (dx / d) * w;
          fy += (dy / d) * w;
        }
        continue;
      }
      const reach = m.def.ranged ? 150 : 250;
      if (d > reach) continue;
      const w = (m.def.damage / 5) * (1 - d / reach) ** 2;
      fx += (dx / d) * w;
      fy += (dy / d) * w;
      danger += w;
    }
    for (const s of this.enemyShots) {
      const dx = h.x - s.x;
      const dy = h.y - s.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > 110) continue;
      // 탄환 진행 방향의 수직으로 피한다
      const sp = Math.hypot(s.vx, s.vy) || 1;
      const side = dx * -s.vy + dy * s.vx > 0 ? 1 : -1;
      const w = 1.2 * (1 - d / 110);
      fx += ((-s.vy / sp) * side) * w;
      fy += ((s.vx / sp) * side) * w;
    }

    // 벽에 몰리지 않도록 가장자리에서 밀어낸다
    const margin = 110;
    const wallW = 2.2;
    const left = h.x - ARENA.x;
    const right = ARENA.x + ARENA.w - h.x;
    const top = h.y - ARENA.y;
    const bottom = ARENA.y + ARENA.h - h.y;
    if (left < margin) fx += wallW * (1 - left / margin);
    if (right < margin) fx -= wallW * (1 - right / margin);
    if (top < margin) fy += wallW * (1 - top / margin);
    if (bottom < margin) fy -= wallW * (1 - bottom / margin);

    // 가장 가까운 경험치로 끌림 (위험할수록 약해진다)
    let best: Gem | null = null;
    let bestD = 420;
    for (const g of this.gems) {
      const d = Math.hypot(g.x - h.x, g.y - h.y);
      if (d < bestD) {
        bestD = d;
        best = g;
      }
    }
    if (best) {
      const w = 0.9 / (1 + danger * 1.5);
      fx += ((best.x - h.x) / (bestD || 1)) * w;
      fy += ((best.y - h.y) / (bestD || 1)) * w;
    } else if (danger < 0.05) {
      // 할 일이 없으면 중앙으로 돌아간다
      const cx = ARENA.x + ARENA.w / 2 - h.x;
      const cy = ARENA.y + ARENA.h / 2 - h.y;
      const d = Math.hypot(cx, cy);
      if (d > 40) {
        fx += (cx / d) * 0.4;
        fy += (cy / d) * 0.4;
      }
    }

    const mag = Math.hypot(fx, fy);
    const tx = mag > 0.02 ? fx / mag : 0;
    const ty = mag > 0.02 ? fy / mag : 0;
    // 방향을 부드럽게 바꿔 떨림을 줄인다
    const k = Math.min(1, dt * 9);
    h.dirX += (tx - h.dirX) * k;
    h.dirY += (ty - h.dirY) * k;

    if (this.skills.bind.active > 0) slow = Math.min(slow, BALANCE.bindSlow);
    h.slowed = slow < 1;
    const r = BALANCE.hero.radius;
    const speed = h.speed * slow;
    h.x = clamp(h.x + h.dirX * speed * dt, ARENA.x + r, ARENA.x + ARENA.w - r);
    h.y = clamp(h.y + h.dirY * speed * dt, ARENA.y + r, ARENA.y + ARENA.h - r);
    h.flash = Math.max(0, h.flash - dt);
    if (h.def.regen > 0) h.hp = Math.min(h.maxHp, h.hp + h.def.regen * this.tune.damage * dt);
  }

  private heroAttack(dt: number) {
    const h = this.hero;
    const cfg = BALANCE.hero;
    const range = h.def.boltRange;

    // 마법탄: 가까운 적부터 조준
    h.boltTimer -= dt;
    if (h.boltTimer <= 0) {
      const targets = this.monsters
        .map((m) => ({ m, d: Math.hypot(m.x - h.x, m.y - h.y) }))
        .filter((t) => t.d <= range)
        .sort((a, b) => a.d - b.d)
        .slice(0, h.boltCount);
      if (targets.length > 0) {
        h.boltTimer = h.boltCooldown;
        for (let i = 0; i < h.boltCount; i++) {
          const t = targets[i % targets.length];
          // 같은 적을 여러 발 쏠 때는 살짝 퍼뜨린다
          const spread = i >= targets.length ? (this.rnd() - 0.5) * 0.3 : 0;
          const ang = Math.atan2(t.m.y - h.y, t.m.x - h.x) + spread;
          this.heroShots.push({
            x: h.x,
            y: h.y,
            vx: Math.cos(ang) * cfg.bolt.speed,
            vy: Math.sin(ang) * cfg.bolt.speed,
            damage: h.boltDamage,
            life: (range + 60) / cfg.bolt.speed,
          });
        }
      } else {
        h.boltTimer = 0.1;
      }
    }

    // 오라: 주변 지속 피해
    if (h.auraLevel > 0) {
      const r = this.auraRadius;
      const dmg = cfg.aura.dpsPerLevel * this.tune.damage * h.auraLevel * dt;
      for (const m of this.monsters) {
        if (Math.hypot(m.x - h.x, m.y - h.y) <= r + m.def.radius) m.hp -= dmg;
      }
    }

    // 회전 칼날
    h.bladeAngle += cfg.blade.spin * dt;
    if (h.blades > 0) {
      const blades = this.bladePositions();
      for (const m of this.monsters) {
        m.bladeCd -= dt;
        if (m.bladeCd > 0) continue;
        for (const b of blades) {
          if (Math.hypot(m.x - b.x, m.y - b.y) <= m.def.radius + 10) {
            m.hp -= cfg.blade.damage * this.tune.damage;
            m.flash = 0.1;
            m.bladeCd = cfg.blade.hitCooldown;
            break;
          }
        }
      }
    }
  }

  bladePositions() {
    const h = this.hero;
    const out: { x: number; y: number }[] = [];
    for (let i = 0; i < h.blades; i++) {
      const a = h.bladeAngle + (i / h.blades) * Math.PI * 2;
      out.push({
        x: h.x + Math.cos(a) * BALANCE.hero.blade.orbit,
        y: h.y + Math.sin(a) * BALANCE.hero.blade.orbit,
      });
    }
    return out;
  }

  private updateMonsters(dt: number) {
    const h = this.hero;
    const hr = BALANCE.hero.radius;
    const frenzy = this.skills.frenzy.active > 0;
    const speedMult = this.mods.speed * (frenzy ? BALANCE.frenzy.speed : 1);
    const rate = frenzy ? BALANCE.frenzy.attackRate : 1;
    const dmgMult = this.monsterDamageMult;

    for (const m of this.monsters) {
      m.flash = Math.max(0, m.flash - dt);
      if (m.def.slowAura) continue;
      m.attackCd -= dt * rate;
      const dx = h.x - m.x;
      const dy = h.y - m.y;
      const d = Math.hypot(dx, dy) || 1;
      const ux = dx / d;
      const uy = dy / d;
      const speed = m.def.speed * speedMult;

      if (m.def.ranged) {
        const rg = m.def.ranged;
        let move = 0;
        if (d > rg.range) move = 1;
        else if (d < rg.range * 0.6) move = -0.7;
        m.x += ux * speed * move * dt;
        m.y += uy * speed * move * dt;
        if (d <= rg.range * 1.1 && m.attackCd <= 0) {
          m.attackCd = rg.cooldown / this.mods.mageRate;
          this.enemyShots.push({
            x: m.x,
            y: m.y,
            vx: ux * rg.shotSpeed,
            vy: uy * rg.shotSpeed,
            damage: m.def.damage * dmgMult,
            life: 2.2,
          });
        }
      } else {
        const touch = hr + m.def.radius;
        if (d > touch) {
          m.x += ux * speed * dt;
          m.y += uy * speed * dt;
        }
        if (m.def.explodes) {
          if (d <= touch + 6) {
            this.damageHero(m.def.damage * dmgMult);
            m.hp = 0;
            m.exploded = true;
            this.events.push({ type: 'explode', x: m.x, y: m.y });
          }
        } else if (d <= touch + 4 && m.attackCd <= 0) {
          m.attackCd = m.def.attackCooldown;
          this.damageHero(m.def.damage * dmgMult);
        }
      }
    }

    // 몬스터끼리 겹치지 않게 밀어낸다
    const ms = this.monsters;
    for (let i = 0; i < ms.length; i++) {
      const a = ms[i];
      for (let j = i + 1; j < ms.length; j++) {
        const b = ms[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const min = a.def.radius + b.def.radius;
        if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
        const d = Math.hypot(dx, dy);
        if (d >= min || d === 0) continue;
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        // 토템은 밀리지 않는다
        const aw = a.def.slowAura ? 0 : b.def.slowAura ? 2 : 1;
        const bw = b.def.slowAura ? 0 : a.def.slowAura ? 2 : 1;
        a.x -= nx * push * aw;
        a.y -= ny * push * aw;
        b.x += nx * push * bw;
        b.y += ny * push * bw;
      }
    }
    for (const m of ms) {
      m.x = clamp(m.x, ARENA.x + m.def.radius, ARENA.x + ARENA.w - m.def.radius);
      m.y = clamp(m.y, ARENA.y + m.def.radius, ARENA.y + ARENA.h - m.def.radius);
    }
  }

  private damageHero(amount: number) {
    amount = Math.round(amount);
    this.hero.hp -= amount;
    this.hero.flash = 0.12;
    this.stats.damageDealt += amount;
    this.events.push({ type: 'heroHit', amount });
  }

  private updateShots(dt: number) {
    const h = this.hero;
    for (const s of this.heroShots) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      for (const m of this.monsters) {
        if (m.hp <= 0) continue;
        if (Math.hypot(m.x - s.x, m.y - s.y) <= m.def.radius + 5) {
          m.hp -= s.damage;
          m.flash = 0.1;
          s.life = 0;
          break;
        }
      }
    }
    this.heroShots = this.heroShots.filter((s) => s.life > 0);

    for (const s of this.enemyShots) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (Math.hypot(h.x - s.x, h.y - s.y) <= BALANCE.hero.radius + 5) {
        this.damageHero(s.damage);
        s.life = 0;
      }
    }
    this.enemyShots = this.enemyShots.filter((s) => s.life > 0);
  }

  private updateGems(dt: number) {
    const h = this.hero;
    const pick = BALANCE.hero.pickupRadius;
    const kept: Gem[] = [];
    for (const g of this.gems) {
      const dx = h.x - g.x;
      const dy = h.y - g.y;
      const d = Math.hypot(dx, dy);
      if (d <= BALANCE.hero.radius + 4) {
        this.gainXp(g.xp);
        continue;
      }
      if (d <= pick) {
        g.x += (dx / d) * 420 * dt;
        g.y += (dy / d) * 420 * dt;
      }
      kept.push(g);
    }
    this.gems = kept;
  }

  private removeDead() {
    const alive: Monster[] = [];
    for (const m of this.monsters) {
      if (m.hp > 0) {
        alive.push(m);
        continue;
      }
      this.stats.lost++;
      if (m.exploded) continue;
      if (this.rnd() >= this.mods.xpDeny) this.gems.push({ x: m.x, y: m.y, xp: m.def.xp });
      this.events.push({ type: 'death', x: m.x, y: m.y, color: m.def.color });
    }
    this.monsters = alive;
  }

  private gainXp(xp: number) {
    const h = this.hero;
    h.xp += xp;
    while (h.xp >= h.xpNeed) {
      h.xp -= h.xpNeed;
      h.level++;
      h.xpNeed = (BALANCE.hero.xpBase + BALANCE.hero.xpGrow * (h.level - 1)) * this.tune.xpNeed;
      this.events.push({ type: 'levelup', upgrade: this.applyUpgrade() });
    }
  }

  /** 영웅이 레벨업할 때 무작위 강화를 하나 얻는다. */
  private applyUpgrade(): HeroUpgradeId {
    const h = this.hero;
    const pool: HeroUpgradeId[] = ['boltDamage', 'boltRate', 'speed', 'heal'];
    if (h.boltCount < 4) pool.push('boltCount');
    if (h.auraLevel < 5) pool.push('aura');
    if (h.blades < 5) pool.push('blade');
    const id = pool[Math.floor(this.rnd() * pool.length)];
    switch (id) {
      case 'boltDamage': h.boltDamage += 4; break;
      case 'boltRate': h.boltCooldown *= 0.86; break;
      case 'speed': h.speed *= 1.06; break;
      case 'heal':
        h.maxHp += 10;
        h.hp = Math.min(h.maxHp, h.hp + 25);
        break;
      case 'boltCount': h.boltCount++; break;
      case 'aura': h.auraLevel++; break;
      case 'blade': h.blades++; break;
    }
    return id;
  }

  /** 이 판에서 얻는 영혼(재화) */
  soulReward(): number {
    const s = BALANCE.souls;
    let souls = this.stats.damageDealt * s.perDamage;
    if (this.result === 'win') souls += s.winBase + s.winPerStage * this.stage;
    return Math.max(1, Math.round(souls * (1 + this.meta.souls * META.souls.per)));
  }
}
