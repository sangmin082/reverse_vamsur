import Phaser from 'phaser';
import { sfx } from '../services/sfx';

const FALLBACK = '"Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif';
/** 본문·버튼 글꼴 */
export const FONT = `"Noto Sans KR", ${FALLBACK}`;
/** 제목·큰 숫자 글꼴 */
export const TITLE_FONT = `"Black Han Sans", "Noto Sans KR", ${FALLBACK}`;

/**
 * 내부 렌더링 배율. 게임 좌표는 가로 720 기준이고, 캔버스는 그 RES 배로 그려 선명하게 한다.
 * 모든 씬은 create() 에서 setupCamera() 를 불러야 한다.
 */
export const RES = Math.min(2, Math.max(1, Math.round(globalThis.devicePixelRatio || 1)));

export function setupCamera(scene: Phaser.Scene) {
  scene.cameras.main.setOrigin(0, 0).setZoom(RES);
}

/** 팔레트. art/gen.mjs 의 P 와 같은 값이다. */
export const COLORS = {
  ink: 0x0b1220,
  bg: 0x0b1220,
  field: 0x121c2e,
  panel: 0x1b2942,
  line: 0x2a3b5e,
  cream: 0xf4ebdd,
  dawn: 0xff6a3d,
  moon: 0xffd166,
  mana: 0x4cc9f0,
  soul: 0x7ae3b5,
  red: 0xef476f,
};
/** 글자색 */
export const TEXT = {
  cream: '#f4ebdd',
  dim: '#8c9ab5',
  ink: '#0b1220',
  dawn: '#ff6a3d',
  moon: '#ffd166',
  mana: '#4cc9f0',
  soul: '#7ae3b5',
  red: '#ef476f',
};

export function label(scene: Phaser.Scene, x: number, y: number, s: string, size: number, color: string = TEXT.cream, title = false) {
  return scene.add.text(x, y, s, {
    fontFamily: title ? TITLE_FONT : FONT,
    fontStyle: title ? 'normal' : '700',
    fontSize: `${size}px`,
    color,
    resolution: RES,
    padding: { x: 2, y: 3 },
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

/** 평면 둥근 사각형. line 을 주면 안쪽에 테두리를 긋는다. */
export function drawBox(
  g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number,
  fill: number, radius = 14, line?: number, lineWidth = 2, alpha = 1,
) {
  g.fillStyle(fill, alpha);
  g.fillRoundedRect(x, y, w, h, radius);
  if (line !== undefined) {
    g.lineStyle(lineWidth, line, 1);
    g.strokeRoundedRect(x + lineWidth / 2, y + lineWidth / 2, w - lineWidth, h - lineWidth, Math.max(2, radius - lineWidth / 2));
  }
}

/** primary: 가장 중요한 행동(새벽 주황), reward: 보상·구매(달 노랑), plain: 그 밖 */
export type ButtonKind = 'primary' | 'reward' | 'plain';

export interface ButtonOptions {
  w: number;
  h: number;
  text: string;
  size?: number;
  kind?: ButtonKind;
  /** 버튼 아래쪽 작은 설명 */
  sub?: string;
  /** 왼쪽에 놓을 아이콘 텍스처 */
  icon?: string;
  onClick: () => void;
}

const KIND: Record<ButtonKind, { fill: number; line?: number; text: string; sub: string }> = {
  primary: { fill: COLORS.dawn, text: TEXT.ink, sub: '#5a2410' },
  reward: { fill: COLORS.moon, text: TEXT.ink, sub: '#5e4712' },
  plain: { fill: COLORS.panel, line: COLORS.line, text: TEXT.cream, sub: TEXT.dim },
};

export class Button extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Graphics;
  readonly title: Phaser.GameObjects.Text;
  readonly subText?: Phaser.GameObjects.Text;
  private iconImg?: Phaser.GameObjects.Image;
  private enabled = true;

  constructor(scene: Phaser.Scene, x: number, y: number, private opts: ButtonOptions) {
    super(scene, x, y);
    const k = KIND[opts.kind ?? 'plain'];
    this.bg = scene.add.graphics();
    const tx = opts.icon ? opts.h * 0.3 : 0;
    this.title = label(scene, tx, opts.sub ? -14 : 0, opts.text, opts.size ?? 28, k.text).setOrigin(0.5);
    this.add([this.bg, this.title]);
    if (opts.sub) {
      this.subText = label(scene, tx, 18, opts.sub, 17, k.sub).setOrigin(0.5).setAlign('center')
        .setWordWrapWidth(opts.w - (opts.icon ? opts.h : 0) - 28);
      this.add(this.subText);
    }
    if (opts.icon) {
      this.iconImg = art(scene, -opts.w / 2 + opts.h * 0.5, 0, opts.icon, opts.h * 0.56);
      this.add(this.iconImg);
    }
    this.redraw();
    this.setSize(opts.w, opts.h);
    this.setInteractive({ useHandCursor: true });
    this.on('pointerdown', () => this.enabled && this.setScale(0.97));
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
    const k = KIND[this.opts.kind ?? 'plain'];
    this.bg.clear();
    drawBox(this.bg, -w / 2, -h / 2, w, h, k.fill, Math.min(16, h / 4), k.line);
    this.setAlpha(this.enabled ? 1 : 0.35);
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
export function dimmer(scene: Phaser.Scene, w: number, h: number, alpha = 0.8) {
  return scene.add.rectangle(w / 2, h / 2, w, h, COLORS.ink, alpha).setInteractive();
}

export function panel(scene: Phaser.Scene, x: number, y: number, w: number, h: number, fill = COLORS.field, alpha = 1) {
  const g = scene.add.graphics();
  drawBox(g, x, y, w, h, fill, 18, COLORS.line, 2, alpha);
  return g;
}

/** 아이콘 + 숫자 (영혼 등). anchor 가 'right' 면 x 가 오른쪽 끝, 'left' 면 왼쪽 끝이다. */
export function counter(scene: Phaser.Scene, x: number, y: number, icon: string, value: number | string, size = 30, anchor: 'left' | 'right' = 'right') {
  const text = label(scene, x, y, String(value), size, TEXT.soul).setOrigin(anchor === 'right' ? 1 : 0, 0.5);
  const iw = size * 1.05;
  if (anchor === 'left') text.setX(x + iw + 8);
  const img = art(scene, anchor === 'right' ? x - text.width - iw / 2 - 6 : x + iw / 2, y - 1, icon, iw);
  return { text, img };
}
