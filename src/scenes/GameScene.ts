import Phaser from 'phaser';
import { ARENA, BALANCE, MONSTERS, MONSTER_ORDER, MonsterId, SCREEN } from '../config';
import { World } from '../sim/world';

const FONT = '"Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", "Malgun Gothic", sans-serif';
const CARD = { y: 1040, w: 216, h: 210, gap: 18 };

const REJECT_TEXT = {
  mana: '마나가 부족합니다',
  tooClose: '영웅과 너무 가깝습니다',
  cap: '몬스터가 너무 많습니다',
} as const;

interface CardView {
  id: MonsterId;
  rect: Phaser.Geom.Rectangle;
  texts: Phaser.GameObjects.Text[];
}

export class GameScene extends Phaser.Scene {
  world!: World;
  private g!: Phaser.GameObjects.Graphics;
  private ui!: Phaser.GameObjects.Graphics;
  private selected: MonsterId = 'bats';
  private cards: CardView[] = [];
  private timerText!: Phaser.GameObjects.Text;
  private heroText!: Phaser.GameObjects.Text;
  private manaText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private resultShown = false;
  private speed = 1;

  constructor() {
    super('game');
  }

  create() {
    const params = new URLSearchParams(location.search);
    this.speed = Number(params.get('speed')) || 1;
    this.world = new World(Number(params.get('seed')) || (Date.now() & 0xffff));
    this.resultShown = false;
    this.selected = 'bats';
    this.cards = [];
    (window as unknown as { __scene: GameScene }).__scene = this;

    this.g = this.add.graphics();
    this.ui = this.add.graphics();

    this.timerText = this.text(SCREEN.w / 2, 14, '', 40).setOrigin(0.5, 0);
    this.add.existing(this.text(SCREEN.w / 2, 62, '새벽까지', 18, '#8d88a8').setOrigin(0.5, 0));
    this.heroText = this.text(24, 20, '', 22);
    this.manaText = this.text(24, 978, '', 24, '#7fc8ff');
    this.hintText = this.text(SCREEN.w / 2, ARENA.y + ARENA.h - 60, '카드를 고르고 전장을 탭해 몬스터를 소환하세요', 24, '#d9d4f0')
      .setOrigin(0.5);
    this.tweens.add({ targets: this.hintText, alpha: 0, delay: 6000, duration: 800 });

    const total = CARD.w * 3 + CARD.gap * 2;
    const x0 = (SCREEN.w - total) / 2;
    MONSTER_ORDER.forEach((id, i) => {
      const def = MONSTERS[id];
      const rect = new Phaser.Geom.Rectangle(x0 + i * (CARD.w + CARD.gap), CARD.y, CARD.w, CARD.h);
      const cx = rect.centerX;
      const texts = [
        this.text(cx, rect.y + 112, def.name, 26).setOrigin(0.5, 0),
        this.text(cx, rect.y + 148, def.desc, 18, '#b5b0cc').setOrigin(0.5, 0),
        this.text(rect.x + 14, rect.y + 10, String(def.cost), 30, '#7fc8ff'),
      ];
      this.cards.push({ id, rect, texts });
    });

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.onTap(p.x, p.y));
  }

  private text(x: number, y: number, s: string, size: number, color = '#ffffff') {
    return this.add.text(x, y, s, { fontFamily: FONT, fontSize: `${size}px`, color });
  }

  private onTap(x: number, y: number) {
    if (this.world.result !== 'playing') return;
    const card = this.cards.find((c) => c.rect.contains(x, y));
    if (card) {
      this.selected = card.id;
      return;
    }
    if (y >= ARENA.y && y <= ARENA.y + ARENA.h) this.world.summon(this.selected, x, y);
  }

  update(_time: number, deltaMs: number) {
    // 탭이 백그라운드였다가 돌아올 때 한 번에 크게 건너뛰지 않도록 제한
    let remaining = Math.min(deltaMs / 1000, 0.1) * this.speed;
    while (remaining > 0) {
      const dt = Math.min(remaining, 1 / 60);
      this.world.step(dt);
      remaining -= dt;
    }
    this.handleEvents();
    this.drawWorld();
    this.drawUi();
    if (this.world.result !== 'playing' && !this.resultShown) this.showResult();
  }

  private handleEvents() {
    const w = this.world;
    for (const e of w.events) {
      if (e.type === 'levelup') {
        this.floatText(w.hero.x, w.hero.y - 40, `LV UP · ${e.text}`, '#ffe27a', 22);
      } else if (e.type === 'heroHit') {
        this.floatText(w.hero.x + Phaser.Math.Between(-14, 14), w.hero.y - 24, `-${e.amount}`, '#ff6b6b', 20);
      } else if (e.type === 'reject') {
        this.floatText(SCREEN.w / 2, ARENA.y + ARENA.h - 120, REJECT_TEXT[e.reason], '#ff9a9a', 22);
      } else if (e.type === 'summon') {
        this.ring(e.x, e.y, MONSTERS[e.id].color);
      } else if (e.type === 'death') {
        this.ring(e.x, e.y, e.color, 14);
      }
    }
    w.events.length = 0;
  }

  private floatText(x: number, y: number, s: string, color: string, size: number) {
    const t = this.text(x, y, s, size, color).setOrigin(0.5).setStroke('#000000', 4);
    this.tweens.add({ targets: t, y: y - 46, alpha: 0, duration: 900, onComplete: () => t.destroy() });
  }

  private ring(x: number, y: number, color: number, size = 40) {
    const c = this.add.circle(x, y, size, color, 0).setStrokeStyle(3, color, 0.9).setScale(0.3);
    this.tweens.add({ targets: c, scale: 1, alpha: 0, duration: 320, onComplete: () => c.destroy() });
  }

  private drawWorld() {
    const g = this.g;
    const w = this.world;
    const h = w.hero;
    g.clear();

    // 전장: 새벽이 다가올수록 밝아진다
    const dawn = 1 - w.timeLeft / BALANCE.duration;
    const bg = Phaser.Display.Color.Interpolate.ColorWithColor(
      Phaser.Display.Color.ValueToColor(0x15122a),
      Phaser.Display.Color.ValueToColor(0x4a3550),
      100,
      Math.round(dawn * 100),
    );
    g.fillStyle(Phaser.Display.Color.GetColor(bg.r, bg.g, bg.b), 1);
    g.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
    g.lineStyle(1, 0xffffff, 0.04);
    for (let x = ARENA.x; x <= ARENA.x + ARENA.w; x += 60) g.lineBetween(x, ARENA.y, x, ARENA.y + ARENA.h);
    for (let y = ARENA.y + 10; y <= ARENA.y + ARENA.h; y += 60) g.lineBetween(ARENA.x, y, ARENA.x + ARENA.w, y);

    // 소환 금지 구역
    g.lineStyle(2, 0xffe27a, 0.22);
    g.strokeCircle(h.x, h.y, BALANCE.summonBlockRadius);
    g.fillStyle(0xffe27a, 0.03);
    g.fillCircle(h.x, h.y, BALANCE.summonBlockRadius);

    if (w.auraRadius > 0) {
      g.fillStyle(0xfff3b0, 0.13);
      g.fillCircle(h.x, h.y, w.auraRadius);
      g.lineStyle(2, 0xfff3b0, 0.4);
      g.strokeCircle(h.x, h.y, w.auraRadius);
    }

    g.fillStyle(0x58e0ff, 1);
    for (const gem of w.gems) g.fillRect(gem.x - 4, gem.y - 4, 8, 8);

    for (const m of w.monsters) {
      g.fillStyle(m.flash > 0 ? 0xffffff : m.def.color, 1);
      g.fillCircle(m.x, m.y, m.def.radius);
      if (m.def.hp >= 20 && m.hp < m.def.hp) {
        const bw = m.def.radius * 2;
        g.fillStyle(0x000000, 0.6);
        g.fillRect(m.x - bw / 2, m.y - m.def.radius - 9, bw, 4);
        g.fillStyle(0xff6b6b, 1);
        g.fillRect(m.x - bw / 2, m.y - m.def.radius - 9, bw * Math.max(0, m.hp / m.def.hp), 4);
      }
    }

    g.fillStyle(0xfff3b0, 1);
    for (const s of w.heroShots) g.fillCircle(s.x, s.y, 5);
    g.fillStyle(0xff5fa2, 1);
    for (const s of w.enemyShots) g.fillCircle(s.x, s.y, 6);

    g.fillStyle(0xe8f4ff, 1);
    for (const b of w.bladePositions()) {
      g.fillTriangle(b.x, b.y - 11, b.x - 9, b.y + 8, b.x + 9, b.y + 8);
    }

    // 영웅
    const r = BALANCE.hero.radius;
    g.fillStyle(h.flash > 0 ? 0xff6b6b : 0xffd23f, 1);
    g.fillCircle(h.x, h.y, r);
    g.lineStyle(3, 0xffffff, 0.9);
    g.strokeCircle(h.x, h.y, r);
  }

  private drawUi() {
    const ui = this.ui;
    const w = this.world;
    const h = w.hero;
    ui.clear();

    // 상단: 영웅 체력
    ui.fillStyle(0x0b0a12, 1);
    ui.fillRect(0, 0, SCREEN.w, ARENA.y);
    ui.fillRect(0, ARENA.y + ARENA.h, SCREEN.w, SCREEN.h - ARENA.y - ARENA.h);
    const hpW = 250;
    ui.fillStyle(0x2a2540, 1);
    ui.fillRoundedRect(24, 56, hpW, 22, 6);
    ui.fillStyle(0xff5a5a, 1);
    ui.fillRoundedRect(24, 56, Math.max(8, hpW * (h.hp / h.maxHp)), 22, 6);
    ui.fillStyle(0x2a2540, 1);
    ui.fillRect(24, 84, hpW, 6);
    ui.fillStyle(0x58e0ff, 1);
    ui.fillRect(24, 84, hpW * (h.xp / h.xpNeed), 6);
    this.heroText.setText(`영웅 Lv.${h.level}   ${Math.ceil(h.hp)} / ${h.maxHp}`);

    const t = Math.ceil(w.timeLeft);
    this.timerText.setText(`${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`);
    this.timerText.setColor(t <= 30 ? '#ff8a6b' : '#ffffff');

    // 마나
    const max = BALANCE.mana.max;
    const pipW = (SCREEN.w - 48 - 150 - (max - 1) * 6) / max;
    for (let i = 0; i < max; i++) {
      const x = 174 + i * (pipW + 6);
      ui.fillStyle(0x1f2b45, 1);
      ui.fillRoundedRect(x, 980, pipW, 26, 5);
      const fill = Phaser.Math.Clamp(w.mana - i, 0, 1);
      if (fill > 0) {
        ui.fillStyle(0x4aa8ff, fill >= 1 ? 1 : 0.45);
        ui.fillRoundedRect(x, 980, Math.max(6, pipW * fill), 26, 5);
      }
    }
    this.manaText.setText(`마나 ${Math.floor(w.mana)}/${max}`);

    // 카드
    for (const c of this.cards) {
      const def = MONSTERS[c.id];
      const affordable = w.mana >= def.cost;
      const sel = this.selected === c.id;
      ui.fillStyle(sel ? 0x2d2850 : 0x1b182c, 1);
      ui.fillRoundedRect(c.rect.x, c.rect.y, c.rect.width, c.rect.height, 14);
      ui.lineStyle(sel ? 4 : 2, sel ? 0xffe27a : 0x3a3558, 1);
      ui.strokeRoundedRect(c.rect.x, c.rect.y, c.rect.width, c.rect.height, 14);
      ui.fillStyle(def.color, 1);
      const cx = c.rect.centerX;
      const cy = c.rect.y + 64;
      if (def.count > 1) {
        for (const [dx, dy] of [[-18, -8], [16, -12], [0, 10], [-22, 14], [22, 12]]) ui.fillCircle(cx + dx, cy + dy, def.radius);
      } else {
        ui.fillCircle(cx, cy, Math.min(30, def.radius * 1.5));
      }
      const alpha = affordable ? 1 : 0.4;
      for (const tx of c.texts) tx.setAlpha(alpha);
      if (!affordable) {
        ui.fillStyle(0x0b0a12, 0.5);
        ui.fillRoundedRect(c.rect.x, c.rect.y, c.rect.width, c.rect.height, 14);
      }
    }
  }

  private showResult() {
    this.resultShown = true;
    const w = this.world;
    const win = w.result === 'win';
    const cx = SCREEN.w / 2;
    const depth = 10;
    this.add.rectangle(cx, SCREEN.h / 2, SCREEN.w, SCREEN.h, 0x000000, 0.72).setDepth(depth);
    this.text(cx, 420, win ? '영웅 처치!' : '새벽이 밝았다…', 60, win ? '#ffe27a' : '#ff9a9a').setOrigin(0.5).setDepth(depth);
    this.text(cx, 500, win ? '어둠의 승리' : '영웅이 살아남았습니다', 28, '#d9d4f0').setOrigin(0.5).setDepth(depth);
    const lines = [
      win ? `걸린 시간  ${Math.round(w.time)}초` : `영웅 남은 체력  ${Math.ceil(w.hero.hp)} / ${w.hero.maxHp}`,
      `영웅 레벨  ${w.hero.level}`,
      `소환한 몬스터  ${w.stats.summoned}`,
      `잃은 몬스터  ${w.stats.killedByHero}`,
    ];
    this.text(cx, 620, lines.join('\n'), 28, '#ffffff').setOrigin(0.5).setAlign('center').setLineSpacing(12).setDepth(depth);
    const btn = this.add.rectangle(cx, 820, 320, 90, 0x6c4cff).setDepth(depth).setInteractive({ useHandCursor: true });
    this.text(cx, 820, '다시 하기', 34).setOrigin(0.5).setDepth(depth);
    btn.on('pointerup', () => this.scene.restart());
  }
}
