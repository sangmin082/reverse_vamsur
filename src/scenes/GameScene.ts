import Phaser from 'phaser';
import { ARENA, MONSTERS, MONSTER_ORDER, MonsterId, SCREEN, SKILLS, SKILL_ORDER, SkillId } from '../config';
import { StrKey, t } from '../i18n';
import { persist, save } from '../save';
import { maybeShowInterstitial, rewardNeedsAd, showRewarded } from '../services/ads';
import { hapticHeavy, hapticResult, hapticTap } from '../services/haptics';
import { sfx } from '../services/sfx';
import { Monster, PactId, World } from '../sim/world';
import { Button, COLORS, RES, art, dimmer, drawPlate, label, panel, setupCamera } from '../ui/widgets';

type Img = Phaser.GameObjects.Image;

const MAX_FLOATERS = 28;
/** 몬스터 그림 크기(게임 좌표). 충돌 반경과는 별개다. */
const UNIT_SIZE: Record<MonsterId, number> = { bats: 46, brute: 100, mage: 72, bomber: 60, totem: 86 };
const HERO_SIZE = 84;
/** 카드 안 그림 크기 */
const CARD_ART: Record<MonsterId, number> = { bats: 84, brute: 92, mage: 88, bomber: 86, totem: 88 };

const Z = { bg: 0, dawn: 0.5, ground: 1, ward: 1.1, aura: 1.2, shadow: 2, gem: 3, unit: 4, shot: 6, bars: 7, fx: 8 };

interface MonsterView {
  img: Img;
  shadow: Img;
  age: number;
  phase: number;
}

interface CardView {
  id: MonsterId;
  rect: Phaser.Geom.Rectangle;
  img: Img;
  texts: Phaser.GameObjects.Text[];
}

interface SkillView {
  id: SkillId;
  rect: Phaser.Geom.Rectangle;
  icon: Img;
  name: Phaser.GameObjects.Text;
  desc: Phaser.GameObjects.Text;
  timer: Phaser.GameObjects.Text;
}

export class GameScene extends Phaser.Scene {
  world!: World;
  /** 배속 (자동 검증에서도 바꾼다) */
  speed = 1;
  private layer!: Phaser.GameObjects.Layer;
  private ground!: Phaser.GameObjects.Graphics;
  private bars!: Phaser.GameObjects.Graphics;
  private ui!: Phaser.GameObjects.Graphics;
  private dawn!: Phaser.GameObjects.Rectangle;
  private ward!: Img;
  private aura!: Img;
  private bind!: Img;
  private heroImg!: Img;
  private heroShadow!: Img;
  private views = new Map<Monster, MonsterView>();
  private pools: Record<'gem' | 'bolt' | 'hex' | 'blade', Img[]> = { gem: [], bolt: [], hex: [], blade: [] };
  private selected: MonsterId = 'bats';
  private cards: CardView[] = [];
  private skillViews: SkillView[] = [];
  private timerText!: Phaser.GameObjects.Text;
  private heroText!: Phaser.GameObjects.Text;
  private hpText!: Phaser.GameObjects.Text;
  private manaText!: Phaser.GameObjects.Text;
  private speedBtn!: Button;
  private overlay: Phaser.GameObjects.Container | null = null;
  private extendOffered = false;
  private resultShown = false;
  private floaters = 0;
  private clock = 0;
  private panelY = 0;

  constructor() {
    super('game');
  }

  create() {
    const params = new URLSearchParams(location.search);
    setupCamera(this);
    this.speed = Number(params.get('speed')) || 1;
    this.world = new World({
      seed: Number(params.get('seed')) || (Date.now() & 0xffffff),
      stage: Number(params.get('stage')) || save.stage,
      meta: save.meta,
    });
    this.overlay = null;
    this.extendOffered = false;
    this.resultShown = false;
    this.floaters = 0;
    this.clock = 0;
    this.cards = [];
    this.skillViews = [];
    this.views = new Map();
    this.pools = { gem: [], bolt: [], hex: [], blade: [] };
    this.selected = 'bats';
    this.panelY = ARENA.y + ARENA.h;
    (window as unknown as { __scene: GameScene }).__scene = this;

    this.createWorldLayer();
    this.createUi();
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.onTap(p.worldX, p.worldY));
  }

  // ── 만들기 ─────────────────────────────────────────────────────────────
  private createWorldLayer() {
    const h = this.world.hero;
    const L = (this.layer = this.add.layer());
    const put = <T extends Phaser.GameObjects.GameObject & { setDepth(z: number): T }>(o: T, z: number) => {
      L.add(o);
      return o.setDepth(z);
    };

    const bg = this.add.image(ARENA.x, ARENA.y, 'bg_field').setOrigin(0, 0).setDisplaySize(720, 1200);
    bg.setCrop(0, 0, bg.frame.width, ARENA.h * RES);
    put(bg, Z.bg);
    this.dawn = put(this.add.rectangle(ARENA.x, ARENA.y, ARENA.w, ARENA.h, 0xff9a5a, 0).setOrigin(0, 0), Z.dawn);
    this.ground = put(this.add.graphics(), Z.ground);
    this.ward = put(this.add.image(h.x, h.y, 'fx_ward'), Z.ward);
    this.aura = put(this.add.image(h.x, h.y, 'fx_aura').setVisible(false), Z.aura);
    this.bind = put(this.add.image(h.x, h.y, 'fx_bind').setVisible(false), Z.aura);
    this.heroShadow = put(art(this, h.x, h.y, 'fx_shadow', 62), Z.shadow);
    this.heroImg = put(art(this, h.x, h.y, `h_${h.def.id}`, HERO_SIZE), Z.unit);
    this.bars = put(this.add.graphics(), Z.bars);
  }

  private createUi() {
    const w = this.world;
    this.ui = this.add.graphics();

    // 상단: 영웅 초상, 체력, 남은 시간
    art(this, 54, 56, `h_${w.hero.def.id}`, 76);
    this.heroText = label(this, 104, 10, '', 23);
    this.hpText = label(this, 104 + 105, 57, '', 17).setOrigin(0.5);
    art(this, 384, 44, 'ic_clock', 40);
    this.timerText = label(this, 462, 40, '', 46).setOrigin(0.5);
    label(this, 462, 80, t('untilDawn'), 17, '#a89fc8').setOrigin(0.5);
    this.speedBtn = new Button(this, 598, 54, {
      w: 64, h: 62, text: `${this.speed}x`, size: 24, color: COLORS.secondary,
      onClick: () => {
        this.speed = this.speed >= 2 ? 1 : 2;
        this.speedBtn.setLabel(`${this.speed}x`);
      },
    });
    new Button(this, 672, 54, { w: 64, h: 62, text: 'II', size: 24, color: COLORS.secondary, onClick: () => this.openPause() });

    // 하단: 마나, 스킬, 카드
    const y0 = this.panelY;
    art(this, 38, y0 + 28, 'ic_mana', 38);
    this.manaText = label(this, 62, y0 + 28, '', 26, '#9fd0ff').setOrigin(0, 0.5);

    SKILL_ORDER.forEach((id, i) => {
      const rect = new Phaser.Geom.Rectangle(16 + i * 348, y0 + 54, 340, 70);
      this.skillViews.push({
        id,
        rect,
        icon: art(this, rect.x + 40, rect.centerY, `ic_${id}`, 52),
        name: label(this, rect.x + 78, rect.y + 6, t(`skill.${id}` as StrKey), 25),
        desc: label(this, rect.x + 78, rect.y + 38, t(`skill.${id}.desc` as StrKey), 17, COLORS.dim),
        timer: label(this, rect.right - 18, rect.centerY, '', 30, '#ffe27a').setOrigin(1, 0.5),
      });
    });

    const ids = MONSTER_ORDER.filter((id) => save.unlocked.includes(id));
    const gap = 10;
    const cw = (SCREEN.w - 32 - gap * (ids.length - 1)) / ids.length;
    const small = ids.length >= 5;
    ids.forEach((id, i) => {
      const def = MONSTERS[id];
      const rect = new Phaser.Geom.Rectangle(16 + i * (cw + gap), y0 + 142, cw, 190);
      const img = art(this, rect.centerX + (small ? 6 : 0), rect.y + 62, `m_${id === 'bats' ? 'bats_a' : id}`, Math.min(CARD_ART[id], cw - 24));
      art(this, rect.x + 24, rect.y + 24, 'ic_mana', 40);
      const texts = [
        label(this, rect.centerX, rect.y + 112, t(`m.${id}` as StrKey), small ? 21 : 25).setOrigin(0.5, 0),
        label(this, rect.centerX, rect.y + 146, t(`m.${id}.desc` as StrKey), small ? 15 : 17, COLORS.dim).setOrigin(0.5, 0)
          .setAlign('center').setWordWrapWidth(cw - 10),
        label(this, rect.x + 24, rect.y + 27, String(def.cost), 23).setOrigin(0.5).setShadow(0, 2, '#1e1430', 0, false, true),
      ];
      if (id === 'bats') texts.push(label(this, rect.right - 12, rect.y + 8, `×${def.count}`, 20, '#ffe27a').setOrigin(1, 0));
      this.cards.push({ id, rect, img, texts });
    });

    const hint = label(this, SCREEN.w / 2, ARENA.y + ARENA.h - 50, t('hint'), 24, '#f0eaff').setOrigin(0.5)
      .setShadow(0, 2, '#1e1430', 0, false, true);
    this.tweens.add({ targets: hint, alpha: 0, delay: 6000, duration: 800 });
  }

  private get busy() {
    return this.overlay !== null;
  }

  private onTap(x: number, y: number) {
    if (this.busy || this.world.result !== 'playing') return;
    const card = this.cards.find((c) => c.rect.contains(x, y));
    if (card) {
      this.selected = card.id;
      sfx('click');
      this.tweens.add({ targets: card.img, scale: card.img.scale * 1.18, duration: 90, yoyo: true });
      return;
    }
    const skill = this.skillViews.find((s) => s.rect.contains(x, y));
    if (skill) {
      if (!this.world.useSkill(skill.id)) sfx('deny');
      return;
    }
    if (y >= ARENA.y && y <= ARENA.y + ARENA.h) this.world.summon(this.selected, x, y);
  }

  update(_time: number, deltaMs: number) {
    const w = this.world;
    let frame = 0;
    if (!this.busy) {
      // 탭이 백그라운드였다가 돌아올 때 한 번에 크게 건너뛰지 않도록 제한
      frame = Math.min(deltaMs / 1000, 0.1) * this.speed;
      let remaining = frame;
      while (remaining > 0) {
        const dt = Math.min(remaining, 1 / 60);
        w.step(dt);
        remaining -= dt;
      }
      this.clock += frame;
    }
    this.handleEvents();
    this.syncWorld(frame);
    this.drawUi();

    if (this.busy) return;
    if (w.pendingPacts) this.openPacts(w.pendingPacts);
    else if (w.result === 'lose' && !w.extended && !this.extendOffered) this.openExtendOffer();
    else if (w.result !== 'playing' && !this.resultShown) this.openResult();
  }

  // ── 이벤트 연출 ────────────────────────────────────────────────────────
  private handleEvents() {
    const w = this.world;
    for (const e of w.events) {
      switch (e.type) {
        case 'levelup':
          this.floatText(w.hero.x, w.hero.y - 62, `LV UP! ${t(`up.${e.upgrade}` as StrKey)}`, '#ffe27a', 24, true);
          this.burst(w.hero.x, w.hero.y, 'fx_aura', 60, 220, 500);
          sfx('levelup');
          break;
        case 'heroHit':
          this.floatText(w.hero.x + Phaser.Math.Between(-18, 18), w.hero.y - 40, `-${e.amount}`, '#ff7a7a', e.amount >= 10 ? 30 : 21);
          sfx('hit');
          if (e.amount >= 10) hapticTap();
          break;
        case 'reject':
          this.floatText(SCREEN.w / 2, ARENA.y + ARENA.h - 110, t(`reject.${e.reason}` as StrKey), '#ffb0b0', 24, true);
          sfx('deny');
          break;
        case 'summon':
          this.burst(e.x, e.y, 'fx_sigil', 50, 150, 520, 1.6);
          sfx('summon');
          break;
        case 'death':
          this.puff(e.x, e.y, e.color);
          break;
        case 'explode':
          this.burst(e.x, e.y, 'fx_boom', 50, 170, 380);
          this.cameras.main.shake(140, 0.006);
          sfx('explode');
          hapticHeavy();
          break;
        case 'skill': {
          const c = SKILLS[e.id].color;
          this.cameras.main.flash(200, (c >> 16) & 0xff, (c >> 8) & 0xff, c & 0xff);
          sfx('skill');
          break;
        }
      }
    }
    w.events.length = 0;
  }

  private floatText(x: number, y: number, s: string, color: string, size: number, important = false) {
    if (!important && this.floaters >= MAX_FLOATERS) return;
    this.floaters++;
    const tx = label(this, x, y, s, size, color).setOrigin(0.5).setStroke('#1e1430', 6).setDepth(5);
    this.tweens.add({
      targets: tx, y: y - 50, alpha: 0, duration: 950, ease: 'Cubic.out',
      onComplete: () => {
        tx.destroy();
        this.floaters--;
      },
    });
  }

  /** 그림 하나가 커지면서 사라진다 */
  private burst(x: number, y: number, key: string, from: number, to: number, ms: number, spin = 0) {
    const img = art(this, x, y, key, from);
    this.layer.add(img.setDepth(key === 'fx_boom' ? Z.fx : Z.ground + 0.05));
    const end = img.scale * (to / from);
    this.tweens.add({ targets: img, scale: end, alpha: 0, angle: spin * 57, duration: ms, ease: 'Cubic.out', onComplete: () => img.destroy() });
  }

  /** 몬스터가 쓰러질 때 흩어지는 입자 */
  private puff(x: number, y: number, color: number) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.random();
      const d = 22 + Math.random() * 22;
      const dot = art(this, x, y, 'fx_dot', 9 + Math.random() * 7).setTint(color);
      this.layer.add(dot.setDepth(Z.fx));
      this.tweens.add({
        targets: dot, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d - 8, alpha: 0, scale: dot.scale * 0.3,
        duration: 380, ease: 'Cubic.out', onComplete: () => dot.destroy(),
      });
    }
  }

  // ── 전장 동기화 ────────────────────────────────────────────────────────
  private pool(kind: keyof GameScene['pools'], key: string, size: number, z: number, count: number) {
    const list = this.pools[kind];
    while (list.length < count) {
      const img = art(this, 0, 0, key, size);
      this.layer.add(img.setDepth(z));
      list.push(img);
    }
    for (let i = 0; i < list.length; i++) list[i].setVisible(i < count);
    return list;
  }

  private syncWorld(dt: number) {
    const w = this.world;
    const h = w.hero;
    const t = this.clock;

    // 새벽이 다가올수록 붉게 밝아진다
    const dawn = Phaser.Math.Clamp(w.time / w.duration, 0, 1);
    this.dawn.setFillStyle(0xff9a5a, dawn * dawn * 0.3);

    // 토템의 둔화 범위
    const g = this.ground;
    g.clear();
    for (const m of w.monsters) {
      if (!m.def.slowAura) continue;
      g.fillStyle(m.def.color, 0.1);
      g.fillCircle(m.x, m.y, m.def.slowAura.radius);
      g.lineStyle(3, 0xe08cff, 0.4);
      g.strokeCircle(m.x, m.y, m.def.slowAura.radius);
    }

    // 영웅 주변
    this.ward.setPosition(h.x, h.y).setDisplaySize(w.blockRadius * 2.048, w.blockRadius * 2.048).setRotation(t * 0.15);
    this.aura.setVisible(w.auraRadius > 0);
    if (w.auraRadius > 0) {
      const d = w.auraRadius * 2.56 * (1 + Math.sin(t * 5) * 0.03);
      this.aura.setPosition(h.x, h.y).setDisplaySize(d, d).setRotation(t * 0.8);
    }
    this.bind.setVisible(h.slowed);
    if (h.slowed) this.bind.setPosition(h.x, h.y + 4).setDisplaySize(96, 96).setRotation(-t * 2);

    // 몬스터
    const frenzy = w.skills.frenzy.active > 0;
    const seen = new Set<Monster>();
    for (const m of w.monsters) {
      seen.add(m);
      let v = this.views.get(m);
      const id = m.def.id;
      const flying = id === 'bats';
      if (!v) {
        const shadow = art(this, m.x, m.y, 'fx_shadow', m.def.radius * (flying ? 2.2 : 3.2));
        const img = art(this, m.x, m.y, flying ? 'm_bats_a' : `m_${id}`, UNIT_SIZE[id]);
        this.layer.add([shadow.setDepth(Z.shadow), img]);
        v = { img, shadow, age: 0, phase: Math.random() * 6.28 };
        this.views.set(m, v);
      }
      v.age += dt;
      const size = UNIT_SIZE[id];
      // 등장할 때 튀어나오듯 커진다
      const pop = v.age < 0.22 ? Phaser.Math.Easing.Back.Out(v.age / 0.22) : 1;
      const still = !!m.def.slowAura;
      const bob = still ? 0 : Math.sin(t * (flying ? 14 : 9) + v.phase);
      const squash = still ? 1 + Math.sin(t * 3 + v.phase) * 0.02 : 1 + bob * 0.05;
      if (flying) v.img.setTexture(Math.sin(t * 22 + v.phase) > 0 ? 'm_bats_a' : 'm_bats_b');
      const base = size / Math.max(v.img.frame.width, v.img.frame.height) * pop;
      v.img.setScale(base * (2 - squash), base * squash);
      v.img.setPosition(m.x, m.y - size * (flying ? 0.5 : 0.22) + (flying ? bob * 3 : 0));
      v.img.setFlipX(h.x < m.x);
      v.img.setDepth(Z.unit + m.y / 10000);
      v.shadow.setPosition(m.x, m.y + m.def.radius * 0.75);
      if (m.flash > 0) v.img.setTintFill(0xffffff);
      else if (frenzy && !still) v.img.setTint(0xff9aa8);
      else v.img.clearTint();
    }
    for (const [m, v] of this.views) {
      if (seen.has(m)) continue;
      v.img.destroy();
      v.shadow.destroy();
      this.views.delete(m);
    }

    // 체력 막대
    const b = this.bars;
    b.clear();
    for (const m of w.monsters) {
      if (m.maxHp < 16 || m.hp >= m.maxHp) continue;
      const bw = Math.max(34, m.def.radius * 2.2);
      const by = m.y - UNIT_SIZE[m.def.id] * 0.78;
      b.fillStyle(COLORS.ink, 1);
      b.fillRoundedRect(m.x - bw / 2 - 2, by - 2, bw + 4, 10, 4);
      b.fillStyle(0xff6b6b, 1);
      b.fillRoundedRect(m.x - bw / 2, by, Math.max(3, bw * Math.max(0, m.hp / m.maxHp)), 6, 3);
    }

    // 영웅
    const moving = Math.hypot(h.dirX, h.dirY) > 0.2;
    const hb = moving ? Math.sin(t * 13) : Math.sin(t * 3) * 0.3;
    const hs = HERO_SIZE / Math.max(this.heroImg.frame.width, this.heroImg.frame.height);
    this.heroImg.setScale(hs * (1 - hb * 0.04), hs * (1 + hb * 0.04));
    this.heroImg.setPosition(h.x, h.y - HERO_SIZE * 0.24 - Math.abs(hb) * (moving ? 4 : 0));
    if (Math.abs(h.dirX) > 0.15) this.heroImg.setFlipX(h.dirX < 0);
    this.heroImg.setDepth(Z.unit + h.y / 10000);
    this.heroShadow.setPosition(h.x, h.y + 16);
    if (h.flash > 0) this.heroImg.setTintFill(0xff6b6b);
    else if (h.slowed) this.heroImg.setTint(0x9fc4ff);
    else this.heroImg.clearTint();

    // 경험치 보석, 탄환, 칼날
    const gems = this.pool('gem', 'fx_gem', 20, Z.gem, w.gems.length);
    w.gems.forEach((gem, i) => gems[i].setPosition(gem.x, gem.y + Math.sin(t * 5 + gem.x) * 2));
    const bolts = this.pool('bolt', 'fx_bolt', 30, Z.shot, w.heroShots.length);
    w.heroShots.forEach((s, i) => bolts[i].setPosition(s.x, s.y).setRotation(Math.atan2(s.vy, s.vx)));
    const hexes = this.pool('hex', 'fx_hex', 28, Z.shot, w.enemyShots.length);
    w.enemyShots.forEach((s, i) => hexes[i].setPosition(s.x, s.y).setRotation(t * 6));
    const bladePos = w.bladePositions();
    const blades = this.pool('blade', 'fx_blade', 34, Z.shot, bladePos.length);
    bladePos.forEach((p, i) => blades[i].setPosition(p.x, p.y).setRotation(Math.atan2(p.y - h.y, p.x - h.x) + Math.PI));
  }

  // ── UI 그리기 ──────────────────────────────────────────────────────────
  private drawUi() {
    const ui = this.ui;
    const w = this.world;
    const h = w.hero;
    const y0 = this.panelY;
    ui.clear();

    // 위·아래 판
    ui.fillStyle(COLORS.bg, 1);
    ui.fillRect(0, 0, SCREEN.w, ARENA.y);
    ui.fillRect(0, y0, SCREEN.w, SCREEN.h - y0);
    ui.fillStyle(COLORS.panelLine, 1);
    ui.fillRect(0, ARENA.y - 4, SCREEN.w, 4);
    ui.fillRect(0, y0, SCREEN.w, 4);

    // 영웅 초상 틀
    ui.fillStyle(COLORS.ink, 1);
    ui.fillCircle(54, 54, 44);
    ui.fillStyle(0x3a2f63, 1);
    ui.fillCircle(54, 54, 40);

    // 체력·경험치
    const bx = 104;
    const bw = 210;
    ui.fillStyle(COLORS.ink, 1);
    ui.fillRoundedRect(bx - 3, 41, bw + 6, 32, 10);
    ui.fillStyle(0x3a2540, 1);
    ui.fillRoundedRect(bx, 44, bw, 26, 8);
    const ratio = Phaser.Math.Clamp(h.hp / h.maxHp, 0, 1);
    if (ratio > 0) {
      ui.fillStyle(0xff5a5a, 1);
      ui.fillRoundedRect(bx, 44, Math.max(14, bw * ratio), 26, 8);
      ui.fillStyle(0xffffff, 0.25);
      ui.fillRoundedRect(bx + 4, 47, Math.max(6, bw * ratio - 8), 8, 4);
    }
    ui.fillStyle(COLORS.ink, 1);
    ui.fillRoundedRect(bx - 3, 77, bw + 6, 14, 6);
    ui.fillStyle(0x58e0ff, 1);
    ui.fillRoundedRect(bx, 80, Math.max(4, bw * (h.xp / h.xpNeed)), 8, 4);
    this.heroText.setText(`${t(`hero.${h.def.id}` as StrKey)}  ${t('heroLv', { n: h.level })}`);
    this.hpText.setText(`${Math.ceil(h.hp)} / ${h.maxHp}`);

    const left = Math.ceil(w.timeLeft);
    this.timerText.setText(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`);
    this.timerText.setColor(left <= 30 ? '#ff9a6b' : '#ffffff');

    // 마나
    const max = w.manaMax;
    const x0 = 118;
    const pipGap = 5;
    const pipW = (SCREEN.w - x0 - 20 - (max - 1) * pipGap) / max;
    for (let i = 0; i < max; i++) {
      const x = x0 + i * (pipW + pipGap);
      ui.fillStyle(COLORS.ink, 1);
      ui.fillRoundedRect(x - 2, y0 + 13, pipW + 4, 30, 8);
      ui.fillStyle(0x1f2b55, 1);
      ui.fillRoundedRect(x, y0 + 15, pipW, 26, 6);
      const fill = Phaser.Math.Clamp(w.mana - i, 0, 1);
      if (fill > 0) {
        ui.fillStyle(fill >= 1 ? 0x4aa8ff : 0x2f6fc0, 1);
        ui.fillRoundedRect(x, y0 + 15, Math.max(8, pipW * fill), 26, 6);
        if (fill >= 1) {
          ui.fillStyle(0xffffff, 0.3);
          ui.fillRoundedRect(x + 4, y0 + 18, pipW - 8, 7, 3);
        }
      }
    }
    this.manaText.setText(String(Math.floor(w.mana)));

    // 스킬
    for (const sv of this.skillViews) {
      const s = w.skills[sv.id];
      const def = SKILLS[sv.id];
      const ready = s.cooldown <= 0;
      const r = sv.rect;
      drawPlate(ui, r.x, r.y, r.width, r.height - 6, ready ? COLORS.secondary : 0x2a2244, COLORS.secondaryDark, 14);
      if (!ready) {
        const total = def.cooldown * w.mods.skillCooldown;
        ui.fillStyle(def.color, 0.3);
        ui.fillRoundedRect(r.x, r.y, Math.max(16, r.width * (1 - s.cooldown / total)), r.height - 6, 14);
      }
      if (ready || s.active > 0) {
        ui.lineStyle(s.active > 0 ? 5 : 3, def.color, 1);
        ui.strokeRoundedRect(r.x + 2, r.y + 2, r.width - 4, r.height - 10, 12);
      }
      const a = ready ? 1 : 0.5;
      sv.icon.setAlpha(a);
      sv.name.setAlpha(a);
      sv.desc.setAlpha(a);
      sv.timer.setText(ready ? '' : String(Math.ceil(s.cooldown)));
    }

    // 카드
    for (const c of this.cards) {
      const affordable = w.mana >= MONSTERS[c.id].cost;
      const sel = this.selected === c.id;
      const r = c.rect;
      drawPlate(ui, r.x, r.y, r.width, r.height - 6, sel ? COLORS.panelHi : COLORS.panel, 0x171028, 16);
      // 그림 뒤 둥근 빛
      ui.fillStyle(MONSTERS[c.id].color, sel ? 0.28 : 0.16);
      ui.fillCircle(r.centerX, r.y + 62, Math.min(48, r.width * 0.36));
      if (sel) {
        ui.lineStyle(5, COLORS.gold, 1);
        ui.strokeRoundedRect(r.x + 1, r.y + 1, r.width - 2, r.height - 8, 15);
      }
      c.img.setAlpha(affordable ? 1 : 0.4);
      for (const tx of c.texts) tx.setAlpha(affordable ? 1 : 0.45);
    }
  }

  // ── 오버레이 ──────────────────────────────────────────────────────────
  private openOverlay(alpha = 0.78) {
    const c = this.add.container(0, 0).setDepth(20);
    c.add(dimmer(this, SCREEN.w, SCREEN.h, alpha));
    this.overlay = c;
    return c;
  }

  private closeOverlay() {
    this.overlay?.destroy();
    this.overlay = null;
  }

  private heading(x: number, y: number, s: string, size: number, color: string) {
    return label(this, x, y, s, size, color, true).setOrigin(0.5).setStroke('#1e1430', 10).setShadow(0, 6, '#1e1430', 0, true, true);
  }

  private openPacts(pacts: PactId[]) {
    const c = this.openOverlay(0.72);
    const cx = SCREEN.w / 2;
    const top = Math.round(SCREEN.h * 0.2);
    sfx('pact');
    c.add([
      this.heading(cx, top, t('pactTitle'), 60, '#d9b8ff'),
      label(this, cx, top + 62, t('pactSub'), 25, COLORS.dim).setOrigin(0.5),
    ]);
    pacts.forEach((id, i) => {
      const y = top + 200 + i * 172;
      const b = new Button(this, cx, y, {
        w: 610, h: 150, color: COLORS.secondary, size: 33, icon: 'ic_pact',
        text: t(`pact.${id}` as StrKey),
        sub: t(`pact.${id}.desc` as StrKey),
        onClick: () => {
          this.world.choosePact(id);
          this.closeOverlay();
        },
      });
      b.setAlpha(0).setScale(0.9);
      this.tweens.add({ targets: b, alpha: 1, scale: 1, duration: 220, delay: i * 90, ease: 'Back.out' });
      c.add(b);
    });
  }

  private openExtendOffer() {
    this.extendOffered = true;
    const w = this.world;
    const c = this.openOverlay();
    const cx = SCREEN.w / 2;
    const top = Math.round(SCREEN.h * 0.3);
    c.add([
      this.heading(cx, top, t('extendTitle'), 54, '#ffb38a'),
      label(this, cx, top + 70, t('extendSub', { n: Math.ceil((w.hero.hp / w.hero.maxHp) * 100) }), 27, '#e6dcff').setOrigin(0.5),
      new Button(this, cx, top + 200, {
        w: 540, h: 116, size: 34, text: t('extend'), icon: 'ic_clock', color: COLORS.green,
        sub: rewardNeedsAd() ? t('adTag') : undefined,
        onClick: async () => {
          const ok = await showRewarded('extend');
          this.closeOverlay();
          if (ok) w.extendTime();
        },
      }),
      new Button(this, cx, top + 336, { w: 320, h: 88, color: COLORS.secondary, text: t('giveUp'), onClick: () => this.closeOverlay() }),
    ]);
  }

  private openResult() {
    this.resultShown = true;
    const w = this.world;
    const win = w.result === 'win';
    const souls = w.soulReward();
    save.runs++;
    save.souls += souls;
    if (win) save.maxStage = Math.max(save.maxStage, w.stage);
    persist();
    sfx(win ? 'win' : 'lose');
    hapticResult(win);

    const c = this.openOverlay();
    const cx = SCREEN.w / 2;
    const top = Math.round(SCREEN.h * 0.15);
    const lines = [
      t('stage', { n: w.stage }),
      win ? t('rTime', { n: Math.round(w.time) }) : t('rHp', { a: Math.ceil(w.hero.hp), b: w.hero.maxHp }),
      t('rLevel', { n: w.hero.level }),
      t('rSummoned', { n: w.stats.summoned }),
    ];
    const title = this.heading(cx, top, win ? t('win') : t('lose'), 68, win ? '#ffe27a' : '#ff9a9a');
    title.setScale(0.4);
    this.tweens.add({ targets: title, scale: 1, duration: 420, ease: 'Back.out' });
    // 승리하면 쓰러진 영웅, 패배하면 당당한 영웅
    const hero = art(this, cx, top + 150, `h_${w.hero.def.id}`, 130);
    if (win) hero.setAngle(90).setTint(0x9a8fb8);
    const soulText = label(this, cx + 24, top + 520, `+${souls}`, 46, '#7fe0ff').setOrigin(0.5);
    const soulIcon = art(this, cx - soulText.width / 2 - 14, top + 518, 'ic_soul', 52);
    c.add([
      title,
      label(this, cx, top + 68, win ? t('winSub') : t('loseSub'), 28, '#e6dcff').setOrigin(0.5),
      hero,
      panel(this, 110, top + 238, SCREEN.w - 220, 214),
      label(this, cx, top + 345, lines.join('\n'), 27).setOrigin(0.5).setAlign('center').setLineSpacing(8),
      soulText,
      soulIcon,
    ]);

    const double: Button = new Button(this, cx, top + 616, {
      w: 460, h: 100, size: 32, color: COLORS.green, icon: 'ic_soul', text: t('double'),
      sub: rewardNeedsAd() ? t('adTag') : undefined,
      onClick: async () => {
        double.setEnabled(false);
        if (await showRewarded('double')) {
          save.souls += souls;
          persist();
          soulText.setText(`+${souls * 2}`).setColor('#ffe27a');
          soulIcon.setX(cx - soulText.width / 2 - 14);
          this.tweens.add({ targets: soulText, scale: 1.3, duration: 160, yoyo: true });
          sfx('levelup');
        } else {
          double.setEnabled(true);
        }
      },
    });
    c.add(double);

    const leave = async (target: 'game' | 'lobby', stage?: number) => {
      if (stage) {
        save.stage = stage;
        persist();
      }
      await maybeShowInterstitial();
      this.overlay = null;
      this.scene.start(target);
    };
    c.add([
      new Button(this, cx, top + 736, {
        w: 460, h: 108, size: 36,
        text: win ? t('next') : t('retry'),
        onClick: () => void leave('game', win ? w.stage + 1 : undefined),
      }),
      new Button(this, cx, top + 856, { w: 300, h: 88, color: COLORS.secondary, text: t('lobby'), onClick: () => void leave('lobby') }),
    ]);
  }

  private openPause() {
    if (this.busy || this.world.result !== 'playing') return;
    const c = this.openOverlay();
    const cx = SCREEN.w / 2;
    const top = Math.round(SCREEN.h * 0.34);
    c.add([
      this.heading(cx, top, t('paused'), 58, '#ffffff'),
      new Button(this, cx, top + 140, { w: 400, h: 108, size: 36, text: t('resume'), onClick: () => this.closeOverlay() }),
      new Button(this, cx, top + 266, {
        w: 300, h: 88, color: COLORS.secondary, text: t('quit'),
        onClick: () => {
          this.overlay = null;
          this.scene.start('lobby');
        },
      }),
    ]);
  }
}
