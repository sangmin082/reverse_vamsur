import Phaser from 'phaser';
import { sfx } from '../services/sfx';

export const FONT = '"Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", "Malgun Gothic", system-ui, sans-serif';

export const COLORS = {
  bg: 0x0b0a12,
  panel: 0x1b182c,
  panelLine: 0x3a3558,
  primary: 0x6c4cff,
  gold: 0xffe27a,
  soul: 0x7fe0ff,
  dim: '#b5b0cc',
};

export function label(scene: Phaser.Scene, x: number, y: number, s: string, size: number, color = '#ffffff') {
  return scene.add.text(x, y, s, { fontFamily: FONT, fontSize: `${size}px`, color, resolution: 2 });
}

export interface ButtonOptions {
  w: number;
  h: number;
  text: string;
  size?: number;
  color?: number;
  /** 버튼 아래쪽 작은 설명 */
  sub?: string;
  onClick: () => void;
}

export class Button extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Graphics;
  readonly title: Phaser.GameObjects.Text;
  readonly subText?: Phaser.GameObjects.Text;
  private enabled = true;
  private fill: number;

  constructor(scene: Phaser.Scene, x: number, y: number, private opts: ButtonOptions) {
    super(scene, x, y);
    this.fill = opts.color ?? COLORS.primary;
    this.bg = scene.add.graphics();
    this.title = label(scene, 0, opts.sub ? -10 : 0, opts.text, opts.size ?? 30).setOrigin(0.5);
    this.add([this.bg, this.title]);
    if (opts.sub) {
      this.subText = label(scene, 0, 20, opts.sub, 18, '#e6e0ff').setOrigin(0.5);
      this.add(this.subText);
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
    this.bg.fillStyle(this.enabled ? this.fill : 0x2a2740, 1);
    this.bg.fillRoundedRect(-w / 2, -h / 2, w, h, Math.min(18, h / 3));
    this.title.setAlpha(this.enabled ? 1 : 0.45);
    this.subText?.setAlpha(this.enabled ? 1 : 0.45);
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

  setFill(color: number) {
    this.fill = color;
    this.redraw();
    return this;
  }
}

/** 화면을 덮는 반투명 막. 아래쪽 입력을 막는다. */
export function dimmer(scene: Phaser.Scene, w: number, h: number, alpha = 0.75) {
  return scene.add.rectangle(w / 2, h / 2, w, h, 0x000000, alpha).setInteractive();
}

export function panel(scene: Phaser.Scene, x: number, y: number, w: number, h: number, fill = COLORS.panel) {
  const g = scene.add.graphics();
  g.fillStyle(fill, 1);
  g.fillRoundedRect(x, y, w, h, 18);
  g.lineStyle(2, COLORS.panelLine, 1);
  g.strokeRoundedRect(x, y, w, h, 18);
  return g;
}
