import Phaser from 'phaser';
import { ARENA, BALANCE, MONSTERS, MONSTER_ORDER, MonsterId, SCREEN, SKILLS, SKILL_ORDER, SkillId } from '../config';
import { StrKey, t } from '../i18n';
import { persist, save } from '../save';
import { maybeShowInterstitial, rewardNeedsAd, showRewarded } from '../services/ads';
import { hapticHeavy, hapticResult, hapticTap } from '../services/haptics';
import { sfx } from '../services/sfx';
import { PactId, World } from '../sim/world';
import { drawHero, drawMonster } from '../ui/draw';
import { Button, COLORS, dimmer, label, panel } from '../ui/widgets';

const MAX_FLOATERS = 28;

interface CardView {
  id: MonsterId;
  rect: Phaser.Geom.Rectangle;
  texts: Phaser.GameObjects.Text[];
}

interface SkillView {
  id: SkillId;
  rect: Phaser.Geom.Rectangle;
  name: Phaser.GameObjects.Text;
  desc: Phaser.GameObjects.Text;
  timer: Phaser.GameObjects.Text;
}

export class GameScene extends Phaser.Scene {
  world!: World;
  /** 배속 (자동 검증에서도 바꾼다) */
  speed = 1;
  private g!: Phaser.GameObjects.Graphics;
  private ui!: Phaser.GameObjects.Graphics;
  private selected: MonsterId = 'bats';
  private cards: CardView[] = [];
  private skillViews: SkillView[] = [];
  private timerText!: Phaser.GameObjects.Text;
  private heroText!: Phaser.GameObjects.Text;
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
    this.cards = [];
    this.skillViews = [];
    this.selected = 'bats';
    this.panelY = ARENA.y + ARENA.h;
    (window as unknown as { __scene: GameScene }).__scene = this;

    this.g = this.add.graphics();
    this.ui = this.add.graphics();

    // 상단
    this.heroText = label(this, 24, 18, '', 22);
    this.timerText = label(this, SCREEN.w / 2, 10, '', 40).setOrigin(0.5, 0);
    label(this, SCREEN.w / 2, 58, t('untilDawn'), 17, '#8d88a8').setOrigin(0.5, 0);
    this.speedBtn = new Button(this, 600, 50, {
      w: 64, h: 56, text: `${this.speed}x`, size: 22, color: 0x2d2850,
      onClick: () => {
        this.speed = this.speed >= 2 ? 1 : 2;
        this.speedBtn.setLabel(`${this.speed}x`);
      },
    });
    new Button(this, 674, 50, { w: 64, h: 56, text: 'II', size: 22, color: 0x2d2850, onClick: () => this.openPause() });

    // 하단: 마나, 스킬, 카드
    const y0 = this.panelY;
    this.manaText = label(this, 24, y0 + 12, '', 22, '#7fc8ff');
    SKILL_ORDER.forEach((id, i) => {
      const rect = new Phaser.Geom.Rectangle(16 + i * 348, y0 + 50, 340, 72);
      this.skillViews.push({
        id,
        rect,
        name: label(this, rect.x + 18, rect.y + 10, t(`skill.${id}` as StrKey), 24),
        desc: label(this, rect.x + 18, rect.y + 42, t(`skill.${id}.desc` as StrKey), 17, COLORS.dim),
        timer: label(this, rect.right - 16, rect.centerY, '', 24, '#ffe27a').setOrigin(1, 0.5),
      });
    });

    const ids = MONSTER_ORDER.filter((id) => save.unlocked.includes(id));
    const gap = 10;
    const cw = (SCREEN.w - 32 - gap * (ids.length - 1)) / ids.length;
    const small = ids.length >= 5;
    ids.forEach((id, i) => {
      const def = MONSTERS[id];
      const rect = new Phaser.Geom.Rectangle(16 + i * (cw + gap), y0 + 134, cw, 200);
      const texts = [
        label(this, rect.centerX, rect.y + 116, t(`m.${id}` as StrKey), small ? 20 : 24).setOrigin(0.5, 0),
        label(this, rect.centerX, rect.y + 148, t(`m.${id}.desc` as StrKey), small ? 15 : 17, COLORS.dim).setOrigin(0.5, 0)
          .setAlign('center').setWordWrapWidth(cw - 10),
        label(this, rect.x + 12, rect.y + 8, String(def.cost), 28, '#7fc8ff'),
      ];
      this.cards.push({ id, rect, texts });
    });

    const hint = label(this, SCREEN.w / 2, ARENA.y + ARENA.h - 50, t('hint'), 23, '#d9d4f0').setOrigin(0.5);
    this.tweens.add({ targets: hint, alpha: 0, delay: 6000, duration: 800 });

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.onTap(p.x, p.y));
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
    if (!this.busy) {
      // 탭이 백그라운드였다가 돌아올 때 한 번에 크게 건너뛰지 않도록 제한
      let remaining = Math.min(deltaMs / 1000, 0.1) * this.speed;
      this.clock += remaining;
      while (remaining > 0) {
        const dt = Math.min(remaining, 1 / 60);
        w.step(dt);
        remaining -= dt;
      }
    }
    this.handleEvents();
    this.drawWorld();
    this.drawUi();

    if (this.busy) return;
    if (w.pendingPacts) this.openPacts(w.pendingPacts);
    else if (w.result === 'lose' && !w.extended && !this.extendOffered) this.openExtendOffer();
    else if (w.result !== 'playing' && !this.resultShown) this.openResult();
  }

  private handleEvents() {
    const w = this.world;
    for (const e of w.events) {
      switch (e.type) {
        case 'levelup':
          this.floatText(w.hero.x, w.hero.y - 44, `LV UP · ${t(`up.${e.upgrade}` as StrKey)}`, '#ffe27a', 22, true);
          sfx('levelup');
          break;
        case 'heroHit':
          this.floatText(w.hero.x + Phaser.Math.Between(-16, 16), w.hero.y - 24, `-${e.amount}`, '#ff6b6b', e.amount >= 10 ? 26 : 19);
          sfx('hit');
          if (e.amount >= 10) hapticTap();
          break;
        case 'reject':
          this.floatText(SCREEN.w / 2, ARENA.y + ARENA.h - 110, t(`reject.${e.reason}` as StrKey), '#ff9a9a', 22, true);
          sfx('deny');
          break;
        case 'summon':
          this.ring(e.x, e.y, MONSTERS[e.id].color, 40);
          sfx('summon');
          break;
        case 'death':
          this.ring(e.x, e.y, e.color, 14);
          break;
        case 'explode':
          this.ring(e.x, e.y, 0xffb04a, 60);
          this.cameras.main.shake(120, 0.006);
          sfx('explode');
          hapticHeavy();
          break;
        case 'skill':
          this.cameras.main.flash(180, ...this.rgb(SKILLS[e.id].color));
          sfx('skill');
          break;
      }
    }
    w.events.length = 0;
  }

  private rgb(color: number): [number, number, number] {
    return [(color >> 16) & 0xff, (color >> 8) & 0xff, color & 0xff];
  }

  private floatText(x: number, y: number, s: string, color: string, size: number, important = false) {
    if (!important && this.floaters >= MAX_FLOATERS) return;
    this.floaters++;
    const tx = label(this, x, y, s, size, color).setOrigin(0.5).setStroke('#000000', 4).setDepth(5);
    this.tweens.add({
      targets: tx, y: y - 46, alpha: 0, duration: 900,
      onComplete: () => {
        tx.destroy();
        this.floaters--;
      },
    });
  }

  private ring(x: number, y: number, color: number, size: number) {
    const c = this.add.circle(x, y, size, color, 0).setStrokeStyle(3, color, 0.9).setScale(0.3);
    this.tweens.add({ targets: c, scale: 1, alpha: 0, duration: 320, onComplete: () => c.destroy() });
  }

  // ── 전장 그리기 ────────────────────────────────────────────────────────
  private drawWorld() {
    const g = this.g;
    const w = this.world;
    const h = w.hero;
    g.clear();

    // 새벽이 다가올수록 밝아진다
    const dawn = Phaser.Math.Clamp(w.time / w.duration, 0, 1);
    const bg = Phaser.Display.Color.Interpolate.ColorWithColor(
      Phaser.Display.Color.ValueToColor(0x15122a),
      Phaser.Display.Color.ValueToColor(0x5a3d55),
      100,
      Math.round(dawn * dawn * 100),
    );
    g.fillStyle(Phaser.Display.Color.GetColor(bg.r, bg.g, bg.b), 1);
    g.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
    g.lineStyle(1, 0xffffff, 0.04);
    for (let x = ARENA.x; x <= ARENA.x + ARENA.w; x += 60) g.lineBetween(x, ARENA.y, x, ARENA.y + ARENA.h);
    for (let y = ARENA.y + 10; y <= ARENA.y + ARENA.h; y += 60) g.lineBetween(ARENA.x, y, ARENA.x + ARENA.w, y);

    // 소환 금지 구역
    g.lineStyle(2, 0xffe27a, 0.22);
    g.strokeCircle(h.x, h.y, w.blockRadius);
    g.fillStyle(0xffe27a, 0.03);
    g.fillCircle(h.x, h.y, w.blockRadius);

    // 토템의 둔화 범위
    for (const m of w.monsters) {
      if (!m.def.slowAura) continue;
      g.fillStyle(m.def.color, 0.07);
      g.fillCircle(m.x, m.y, m.def.slowAura.radius);
      g.lineStyle(2, m.def.color, 0.3);
      g.strokeCircle(m.x, m.y, m.def.slowAura.radius);
    }

    if (w.auraRadius > 0) {
      g.fillStyle(0xfff3b0, 0.13);
      g.fillCircle(h.x, h.y, w.auraRadius);
      g.lineStyle(2, 0xfff3b0, 0.4);
      g.strokeCircle(h.x, h.y, w.auraRadius);
    }

    g.fillStyle(0x58e0ff, 1);
    for (const gem of w.gems) {
      g.fillTriangle(gem.x, gem.y - 6, gem.x - 5, gem.y, gem.x + 5, gem.y);
      g.fillTriangle(gem.x, gem.y + 6, gem.x - 5, gem.y, gem.x + 5, gem.y);
    }

    const frenzy = w.skills.frenzy.active > 0;
    for (const m of w.monsters) {
      if (frenzy && !m.def.slowAura) {
        g.fillStyle(0xff5a7a, 0.35);
        g.fillCircle(m.x, m.y, m.def.radius + 5);
      }
      drawMonster(g, m.def.id, m.x, m.y, m.def.radius, m.flash > 0 ? 0xffffff : m.def.color, this.clock);
      if (m.maxHp >= 16 && m.hp < m.maxHp) {
        const bw = m.def.radius * 2;
        const by = m.y - m.def.radius * (m.def.id === 'mage' ? 2.1 : 1.4) - 8;
        g.fillStyle(0x000000, 0.6);
        g.fillRect(m.x - bw / 2, by, bw, 4);
        g.fillStyle(0xff6b6b, 1);
        g.fillRect(m.x - bw / 2, by, bw * Math.max(0, m.hp / m.maxHp), 4);
      }
    }

    g.fillStyle(0xfff3b0, 1);
    for (const s of w.heroShots) g.fillCircle(s.x, s.y, 5);
    g.fillStyle(0xff5fa2, 1);
    for (const s of w.enemyShots) g.fillCircle(s.x, s.y, 6);

    g.fillStyle(0xe8f4ff, 1);
    for (const b of w.bladePositions()) g.fillTriangle(b.x, b.y - 11, b.x - 9, b.y + 8, b.x + 9, b.y + 8);

    if (h.slowed) {
      g.lineStyle(4, 0x6fa8ff, 0.8);
      g.strokeCircle(h.x, h.y, BALANCE.hero.radius + 8);
    }
    drawHero(g, h.def.id, h.x, h.y, BALANCE.hero.radius, h.flash > 0 ? 0xff6b6b : h.def.color);
  }

  // ── UI 그리기 ──────────────────────────────────────────────────────────
  private drawUi() {
    const ui = this.ui;
    const w = this.world;
    const h = w.hero;
    const y0 = this.panelY;
    ui.clear();

    ui.fillStyle(COLORS.bg, 1);
    ui.fillRect(0, 0, SCREEN.w, ARENA.y);
    ui.fillRect(0, y0, SCREEN.w, SCREEN.h - y0);

    // 영웅 체력·경험치
    const hpW = 250;
    ui.fillStyle(0x2a2540, 1);
    ui.fillRoundedRect(24, 54, hpW, 22, 6);
    ui.fillStyle(0xff5a5a, 1);
    ui.fillRoundedRect(24, 54, Math.max(8, hpW * (h.hp / h.maxHp)), 22, 6);
    ui.fillStyle(0x2a2540, 1);
    ui.fillRect(24, 82, hpW, 6);
    ui.fillStyle(0x58e0ff, 1);
    ui.fillRect(24, 82, hpW * (h.xp / h.xpNeed), 6);
    this.heroText.setText(
      `${t(`hero.${h.def.id}` as StrKey)} ${t('heroLv', { n: h.level })}   ${Math.ceil(h.hp)} / ${h.maxHp}`,
    );

    const left = Math.ceil(w.timeLeft);
    this.timerText.setText(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`);
    this.timerText.setColor(left <= 30 ? '#ff8a6b' : '#ffffff');

    // 마나
    const max = w.manaMax;
    const x0 = 170;
    const pipGap = 5;
    const pipW = (SCREEN.w - x0 - 24 - (max - 1) * pipGap) / max;
    for (let i = 0; i < max; i++) {
      const x = x0 + i * (pipW + pipGap);
      ui.fillStyle(0x1f2b45, 1);
      ui.fillRoundedRect(x, y0 + 12, pipW, 26, 5);
      const fill = Phaser.Math.Clamp(w.mana - i, 0, 1);
      if (fill > 0) {
        ui.fillStyle(0x4aa8ff, fill >= 1 ? 1 : 0.45);
        ui.fillRoundedRect(x, y0 + 12, Math.max(6, pipW * fill), 26, 5);
      }
    }
    this.manaText.setText(`${t('mana')} ${Math.floor(w.mana)}/${max}`);

    // 스킬
    for (const sv of this.skillViews) {
      const s = w.skills[sv.id];
      const def = SKILLS[sv.id];
      const ready = s.cooldown <= 0;
      const r = sv.rect;
      ui.fillStyle(ready ? 0x2d2850 : 0x1b182c, 1);
      ui.fillRoundedRect(r.x, r.y, r.width, r.height, 12);
      if (!ready) {
        const total = def.cooldown * w.mods.skillCooldown;
        ui.fillStyle(def.color, 0.25);
        ui.fillRoundedRect(r.x, r.y, Math.max(12, r.width * (1 - s.cooldown / total)), r.height, 12);
      }
      ui.lineStyle(s.active > 0 ? 4 : 2, def.color, ready || s.active > 0 ? 1 : 0.4);
      ui.strokeRoundedRect(r.x, r.y, r.width, r.height, 12);
      sv.name.setAlpha(ready ? 1 : 0.55);
      sv.desc.setAlpha(ready ? 1 : 0.55);
      sv.timer.setText(ready ? '' : String(Math.ceil(s.cooldown)));
    }

    // 카드
    for (const c of this.cards) {
      const def = MONSTERS[c.id];
      const affordable = w.mana >= def.cost;
      const sel = this.selected === c.id;
      const r = c.rect;
      ui.fillStyle(sel ? 0x2d2850 : COLORS.panel, 1);
      ui.fillRoundedRect(r.x, r.y, r.width, r.height, 14);
      ui.lineStyle(sel ? 4 : 2, sel ? COLORS.gold : COLORS.panelLine, 1);
      ui.strokeRoundedRect(r.x, r.y, r.width, r.height, 14);
      const cx = r.centerX;
      const cy = r.y + 66;
      if (c.id === 'bats') {
        for (const [dx, dy] of [[-20, -10], [18, -14], [0, 12]]) drawMonster(ui, c.id, cx + dx, cy + dy, 9, def.color);
      } else {
        drawMonster(ui, c.id, cx, cy + (c.id === 'mage' || c.id === 'bomber' ? 8 : 0), Math.min(26, def.radius * 1.5), def.color);
      }
      for (const tx of c.texts) tx.setAlpha(affordable ? 1 : 0.4);
      if (!affordable) {
        ui.fillStyle(COLORS.bg, 0.5);
        ui.fillRoundedRect(r.x, r.y, r.width, r.height, 14);
      }
    }
  }

  // ── 오버레이 ──────────────────────────────────────────────────────────
  private openOverlay(alpha = 0.75) {
    const c = this.add.container(0, 0).setDepth(20);
    c.add(dimmer(this, SCREEN.w, SCREEN.h, alpha));
    this.overlay = c;
    return c;
  }

  private closeOverlay() {
    this.overlay?.destroy();
    this.overlay = null;
  }

  private openPacts(pacts: PactId[]) {
    const c = this.openOverlay(0.7);
    const cx = SCREEN.w / 2;
    const top = Math.round(SCREEN.h * 0.2);
    sfx('pact');
    c.add([
      label(this, cx, top, t('pactTitle'), 52, '#c79bff').setOrigin(0.5),
      label(this, cx, top + 56, t('pactSub'), 24, COLORS.dim).setOrigin(0.5),
    ]);
    pacts.forEach((id, i) => {
      const y = top + 190 + i * 170;
      c.add(new Button(this, cx, y, {
        w: 600, h: 146, color: 0x2d2850, size: 32,
        text: t(`pact.${id}` as StrKey),
        sub: t(`pact.${id}.desc` as StrKey),
        onClick: () => {
          this.world.choosePact(id);
          this.closeOverlay();
        },
      }));
    });
  }

  private adLabel(text: string) {
    return rewardNeedsAd() ? `▶ ${text}` : text;
  }

  private openExtendOffer() {
    this.extendOffered = true;
    const w = this.world;
    const c = this.openOverlay();
    const cx = SCREEN.w / 2;
    const top = Math.round(SCREEN.h * 0.3);
    c.add([
      label(this, cx, top, t('extendTitle'), 50, '#ffb38a').setOrigin(0.5),
      label(this, cx, top + 64, t('extendSub', { n: Math.ceil((w.hero.hp / w.hero.maxHp) * 100) }), 26, '#d9d4f0').setOrigin(0.5),
      new Button(this, cx, top + 190, {
        w: 520, h: 110, size: 34, text: this.adLabel(t('extend')), sub: rewardNeedsAd() ? t('adTag') : undefined,
        onClick: async () => {
          const ok = await showRewarded('extend');
          this.closeOverlay();
          if (ok) w.extendTime();
        },
      }),
      new Button(this, cx, top + 320, { w: 320, h: 84, color: 0x2d2850, text: t('giveUp'), onClick: () => this.closeOverlay() }),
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
    const top = Math.round(SCREEN.h * 0.17);
    const lines = [
      t('stage', { n: w.stage }),
      win ? t('rTime', { n: Math.round(w.time) }) : t('rHp', { a: Math.ceil(w.hero.hp), b: w.hero.maxHp }),
      t('rLevel', { n: w.hero.level }),
      t('rSummoned', { n: w.stats.summoned }),
    ];
    const soulText = label(this, cx, top + 380, `◆ ${t('rSouls', { n: souls })}`, 36, '#7fe0ff').setOrigin(0.5);
    c.add([
      label(this, cx, top, win ? t('win') : t('lose'), 60, win ? '#ffe27a' : '#ff9a9a').setOrigin(0.5),
      label(this, cx, top + 70, win ? t('winSub') : t('loseSub'), 28, '#d9d4f0').setOrigin(0.5),
      panel(this, 110, top + 120, SCREEN.w - 220, 200),
      label(this, cx, top + 220, lines.join('\n'), 26).setOrigin(0.5).setAlign('center').setLineSpacing(10),
      soulText,
    ]);

    const double: Button = new Button(this, cx, top + 470, {
      w: 440, h: 92, size: 30, color: 0x2a8f6a, text: this.adLabel(t('double')), sub: rewardNeedsAd() ? t('adTag') : undefined,
      onClick: async () => {
        double.setEnabled(false);
        if (await showRewarded('double')) {
          save.souls += souls;
          persist();
          soulText.setText(`◆ ${t('rSouls', { n: souls * 2 })}  ${t('doubled')}`);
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
      new Button(this, cx, top + 590, {
        w: 440, h: 100, size: 34,
        text: win ? t('next') : t('retry'),
        onClick: () => void leave('game', win ? w.stage + 1 : undefined),
      }),
      new Button(this, cx, top + 705, { w: 300, h: 84, color: 0x2d2850, text: t('lobby'), onClick: () => void leave('lobby') }),
    ]);
  }

  private openPause() {
    if (this.busy || this.world.result !== 'playing') return;
    const c = this.openOverlay();
    const cx = SCREEN.w / 2;
    const top = Math.round(SCREEN.h * 0.34);
    c.add([
      label(this, cx, top, t('paused'), 52).setOrigin(0.5),
      new Button(this, cx, top + 130, { w: 400, h: 100, size: 34, text: t('resume'), onClick: () => this.closeOverlay() }),
      new Button(this, cx, top + 250, {
        w: 300, h: 84, color: 0x2d2850, text: t('quit'),
        onClick: () => {
          this.overlay = null;
          this.scene.start('lobby');
        },
      }),
    ]);
  }
}
