import Phaser from 'phaser';
import { sfx } from '../services/sfx';

const FALLBACK = '"Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif';
/** 본문·버튼 글꼴 */
export const FONT = `"Jua", ${FALLBACK}`;
/** 제목 글꼴 */
export const TITLE_FONT = `"Black Han Sans", "Jua", ${FALLBACK}`;

/**
 * 내부 렌더링 배율. 게임 좌표는 가로 720 기준이고, 캔버스는 그 RES 배로 그려 선명하게 한다.
 * 모든 씬은 create() 에서 setupCamera() 를 불러야 한다.
 */
export const RES = Math.min(2, Math.max(1, Math.round(globalThis.devicePixelRatio || 1)));

export function setupCamera(scene: Phaser.Scene) {
  scene.cameras.main.setOrigin(0, 0).setZoom(RES);
}

export const COLORS = {
  ink: 0x1e1430,
  bg: 0x120d22,
  panel: 0x241b3f,
  panelHi: 0x33285a,
  panelLine: 0x4a3d78,
  primary: 0x7a52ff,
  primaryDark: 0x4b2fb0,
  secondary: 0x3a2f63,
  secondaryDark: 0x241b3f,
  green: 0x2fa37a,
  greenDark: 0x1c6e52,
  gold: 0xffe27a,
  soul: 0x7fe0ff,
  dim: '#b9b0d8',
};

export function label(scene: Phaser.Scene, x: number, y: number, s: string, size: number, color = '#ffffff', title = false) {
  return scene.add.text(x, y, s, {
    fontFamily: title ? TITLE_FONT : FONT,
    fontSize: `${size}px`,
    color,
    resolution: RES,
    padding: { x: 2, y: 4 },
  });
}

/** 벡터 아트를 주어진 크기(긴 변 기준)로 놓는다 */
export function art(scene: Phaser.Scene, x: number, y: number, key: string, size: number) {
  const img = scene.add.image(x, y, key);
  fit(img, size);
  return img;
}

export function fit(img: Phaser.GameObjects.Image, size: number) {
  const f = img.frame;
  img.setScale(size / Math.max(f.width, f.height));
  return img;
}

/** 두꺼운 테두리와 아래 그림자가 있는 둥근 판 */
export function drawPlate(
  g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number,
  fill: number, dark: number, radius = 16, depth = 6,
) {
  g.fillStyle(COLORS.ink, 1);
  g.fillRoundedRect(x - 3, y - 3, w + 6, h + depth + 6, radius + 3);
  g.fillStyle(dark, 1);
  g.fillRoundedRect(x, y, w, h + depth, radius);
  g.fillStyle(fill, 1);
  g.fillRoundedRect(x, y, w, h, radius);
  // 위쪽 하이라이트
  g.fillStyle(0xffffff, 0.14);
  g.fillRoundedRect(x + 6, y + 5, w - 12, Math.min(h * 0.36, 22), { tl: radius - 6, tr: radius - 6, bl: 8, br: 8 });
}

export interface ButtonOptions {
  w: number;
  h: number;
  text: string;
  size?: number;
  color?: number;
  dark?: number;
  /** 버튼 아래쪽 작은 설명 */
  sub?: string;
  /** 왼쪽에 놓을 아이콘 텍스처 */
  icon?: string;
  onClick: () => void;
}

export class Button extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Graphics;
  readonly title: Phaser.GameObjects.Text;
  readonly subText?: Phaser.GameObjects.Text;
  private iconImg?: Phaser.GameObjects.Image;
  private enabled = true;
  private fill: number;
  private dark: number;

  constructor(scene: Phaser.Scene, x: number, y: number, private opts: ButtonOptions) {
    super(scene, x, y);
    this.fill = opts.color ?? COLORS.primary;
    this.dark = opts.dark ?? (this.fill === COLORS.primary ? COLORS.primaryDark : this.fill === COLORS.green ? COLORS.greenDark : COLORS.secondaryDark);
    this.bg = scene.add.graphics();
    const tx = opts.icon ? opts.h * 0.32 : 0;
    this.title = label(scene, tx, opts.sub ? -13 : -2, opts.text, opts.size ?? 30).setOrigin(0.5);
    this.title.setShadow(0, 2, '#1e1430', 0, false, true);
    this.add([this.bg, this.title]);
    if (opts.sub) {
      this.subText = label(scene, tx, 17, opts.sub, 17, '#e6e0ff').setOrigin(0.5).setAlign('center')
        .setWordWrapWidth(opts.w - (opts.icon ? opts.h : 0) - 28);
      this.add(this.subText);
    }
    if (opts.icon) {
      this.iconImg = art(scene, -opts.w / 2 + opts.h * 0.52, -2, opts.icon, opts.h * 0.62);
      this.add(this.iconImg);
    }
    this.redraw();
    this.setSize(opts.w, opts.h);
    this.setInteractive({ useHandCursor: true });
    this.on('pointerdown', () => this.enabled && this.setScale(0.96));
    this.on('pointerout', () => this.setScale(1));
    this.on('pointerup', () => {
      this.setScale(1);
      if (!this.enabled) return;
      sfx('click');
      this.opts.onClick();
    });
    scene.add.existing(this);
  }

  private redraw() {
    const { w, h } = this.opts;
    this.bg.clear();
    if (this.enabled) drawPlate(this.bg, -w / 2, -h / 2 - 3, w, h - 3, this.fill, this.dark, Math.min(18, h / 3));
    else drawPlate(this.bg, -w / 2, -h / 2 - 3, w, h - 3, 0x2c2644, 0x1c1730, Math.min(18, h / 3));
    const a = this.enabled ? 1 : 0.45;
    this.title.setAlpha(a);
    this.subText?.setAlpha(a);
    this.iconImg?.setAlpha(a);
  }

  setEnabled(on: boolean) {
    if (this.enabled !== on) {
      this.enabled = on;
      this.redraw();
    }
    return this;
  }

  setLabel(text: string, sub?: string) {
    this.title.setText(text);
    if (sub !== undefined) this.subText?.setText(sub);
    return this;
  }
}

/** 화면을 덮는 반투명 막. 아래쪽 입력을 막는다. */
export function dimmer(scene: Phaser.Scene, w: number, h: number, alpha = 0.75) {
  return scene.add.rectangle(w / 2, h / 2, w, h, 0x0a0616, alpha).setInteractive();
}

export function panel(scene: Phaser.Scene, x: number, y: number, w: number, h: number, fill = COLORS.panel, alpha = 1) {
  const g = scene.add.graphics();
  g.fillStyle(COLORS.ink, alpha);
  g.fillRoundedRect(x - 3, y - 3, w + 6, h + 6, 21);
  g.fillStyle(fill, alpha);
  g.fillRoundedRect(x, y, w, h, 18);
  g.lineStyle(2, COLORS.panelLine, alpha);
  g.strokeRoundedRect(x + 4, y + 4, w - 8, h - 8, 14);
  return g;
}

/** 아이콘 + 숫자 (영혼 등). 오른쪽 정렬 기준점 x. */
export function counter(scene: Phaser.Scene, x: number, y: number, icon: string, value: number | string, size = 30, color = '#7fe0ff') {
  const text = label(scene, x, y, String(value), size, color).setOrigin(1, 0.5);
  const img = art(scene, x - text.width - size * 0.62, y - 1, icon, size * 1.05);
  return { text, img };
}
