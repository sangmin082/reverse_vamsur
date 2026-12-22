import Phaser from 'phaser';
import { SCREEN, heroForStage } from '../config';
import { StrKey, t } from '../i18n';
import { persist, save } from '../save';
import { setBanner } from '../services/ads';
import { buyNoAds, noAdsPrice, restorePurchases, storeAvailable } from '../services/purchases';
import { Button, COLORS, TEXT, art, counter, dimmer, fit, label, panel, setupCamera } from '../ui/widgets';

export class LobbyScene extends Phaser.Scene {
  private stageText!: Phaser.GameObjects.Text;
  private heroName!: Phaser.GameObjects.Text;
  private heroDesc!: Phaser.GameObjects.Text;
  private cleared!: Phaser.GameObjects.Text;
  private heroArt!: Phaser.GameObjects.Image;
  private prevBtn!: Button;
  private nextBtn!: Button;

  constructor() {
    super('lobby');
  }

  create() {
    const W = SCREEN.w;
    // 배너 광고가 있으면 그만큼 아래를 비운다
    const H = SCREEN.h - setBanner(true);
    const cx = W / 2;
    setupCamera(this);
    (window as unknown as { __scene: Phaser.Scene }).__scene = this;

    // 배경: 아래(언덕)를 화면 아래에 맞춘다
    this.add.image(0, H, 'bg_lobby').setOrigin(0, 1).setDisplaySize(W, 1600);
    this.add.circle(W - 92, 96, 44, COLORS.moon);

    counter(this, 32, 56, 'ic_soul', save.souls, 34, 'left');

    // 제목
    // 세로 배치: 제목, 용사, 버튼, 군단 네 덩어리 사이의 간격을 화면 높이에 맞춰 나눈다
    const top = Math.round(H * 0.13) - 50;
    const gap = Math.max(24, (H - top - 1057) / 3);
    const ty = top + 50;
    const title = label(this, 40, ty, t('title'), 96, TEXT.cream, true).setOrigin(0, 0.5);
    if (title.width > W - 190) title.setFontSize(Math.floor((96 * (W - 190)) / title.width));
    this.add.rectangle(44, ty + 62, 72, 6, COLORS.dawn).setOrigin(0, 0.5);
    label(this, 40, ty + 98, t('subtitle'), 24, TEXT.dim).setOrigin(0, 0.5);

    // 이번에 잡을 용사
    const py = Math.round(top + 165 + gap) + 16;
    const by = Math.round(py + 454 + gap);
    this.add.circle(cx, py + 190, 150, COLORS.panel);
    this.add.circle(cx, py + 190, 150).setStrokeStyle(2, COLORS.line);
    this.stageText = label(this, cx, py, '', 30, TEXT.moon).setOrigin(0.5);
    this.cleared = label(this, cx, py, '✓', 28, TEXT.soul).setOrigin(0.5);
    art(this, cx, py + 286, 'fx_shadow', 170);
    this.heroArt = this.add.image(cx, py + 190, 'h_knight');
    this.tweens.add({ targets: this.heroArt, y: py + 182, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.heroName = label(this, cx, py + 384, '', 40, TEXT.cream, true).setOrigin(0.5);
    this.heroDesc = label(this, cx, py + 430, '', 21, TEXT.dim).setOrigin(0.5).setAlign('center').setWordWrapWidth(W - 160);
    this.prevBtn = new Button(this, 92, py + 190, { w: 72, h: 96, text: '‹', size: 44, onClick: () => this.changeStage(-1) });
    this.nextBtn = new Button(this, W - 92, py + 190, { w: 72, h: 96, text: '›', size: 44, onClick: () => this.changeStage(1) });

    new Button(this, cx, by + 56, { w: W - 80, h: 112, text: t('start'), size: 38, kind: 'primary', onClick: () => this.scene.start('game') });
    const half = (W - 80 - 16) / 2;
    new Button(this, 40 + half / 2, by + 168, { w: half, h: 88, text: t('upgrades'), onClick: () => this.scene.start('upgrade') });
    new Button(this, W - 40 - half / 2, by + 168, { w: half, h: 88, text: t('settings'), onClick: () => this.openSettings() });

    // 언덕 위의 내 군단
    const baseY = H - 124;
    const crew: [string, number, number][] = [['m_brute', 104, 140], ['m_mage', 242, 112], ['m_bats_a', 366, 80], ['m_bomber', 486, 104], ['m_totem', 616, 124]];
    // 화면이 짧아 버튼과 겹치면 군단은 그리지 않는다
    const crewFits = baseY - 96 >= by + 212;
    crew.forEach(([key, x, size], i) => {
      if (!crewFits) return;
      const owned = i < 3 || save.unlocked.includes(key.slice(2) as never);
      art(this, x, baseY + 52, 'fx_shadow', size * 0.9);
      const img = art(this, x, baseY + (key === 'm_bats_a' ? -36 : 0), key, size);
      if (!owned) img.setTintFill(COLORS.line);
      this.tweens.add({ targets: img, y: img.y - 6, duration: 800 + i * 130, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    });

    if (save.runs === 0) {
      const hy = by + 212 + (gap - 80) / 2;
      if (gap >= 100) {
        label(this, cx, hy, t('howto'), 19, TEXT.dim).setOrigin(0.5, 0).setAlign('center').setLineSpacing(3).setWordWrapWidth(W - 80);
      }
    }

    save.stage = Phaser.Math.Clamp(save.stage, 1, save.maxStage + 1);
    this.refreshStage();
  }

  private changeStage(d: number) {
    save.stage = Phaser.Math.Clamp(save.stage + d, 1, save.maxStage + 1);
    persist();
    this.refreshStage();
  }

  private refreshStage() {
    const def = heroForStage(save.stage);
    this.stageText.setText(t('stage', { n: save.stage }));
    this.cleared.setVisible(save.stage <= save.maxStage).setX(SCREEN.w / 2 + this.stageText.width / 2 + 22);
    this.heroName.setText(t(`hero.${def.id}` as StrKey));
    this.heroDesc.setText(t(`hero.${def.id}.desc` as StrKey));
    fit(this.heroArt.setTexture(`h_${def.id}`), 200);
    this.prevBtn.setEnabled(save.stage > 1);
    this.nextBtn.setEnabled(save.stage <= save.maxStage);
  }

  private openSettings() {
    const W = SCREEN.w;
    const H = SCREEN.h;
    const cx = W / 2;
    const layer = this.add.container(0, 0).setDepth(20);
    const rows = storeAvailable() ? 4 : 2;
    const ph = 120 + rows * 104 + 120;
    const py = (H - ph) / 2;
    const bw = W - 200;
    layer.add([dimmer(this, W, H), panel(this, 60, py, W - 120, ph), label(this, cx, py + 62, t('settings'), 40, TEXT.cream, true).setOrigin(0.5)]);

    const toggle = (y: number, key: 'sound' | 'haptics') => {
      const text = () => `${t(key)}  ${save[key] ? t('on') : t('off')}`;
      const b: Button = new Button(this, cx, y, {
        w: bw, h: 88, text: text(),
        onClick: () => {
          save[key] = !save[key];
          persist();
          b.setLabel(text());
        },
      });
      layer.add(b);
    };
    let y = py + 156;
    toggle(y, 'sound');
    toggle((y += 104), 'haptics');

    if (storeAvailable()) {
      const buy: Button = new Button(this, cx, (y += 104), {
        w: bw, h: 92, text: save.noAds ? `${t('removeAds')} ✓` : t('removeAds'), sub: save.noAds ? t('purchased') : t('removeAdsDesc'),
        size: 26, kind: 'reward',
        onClick: async () => {
          if (await buyNoAds()) this.scene.restart();
        },
      });
      buy.setEnabled(!save.noAds);
      if (!save.noAds) void noAdsPrice().then((p) => p && buy.active && buy.setLabel(`${t('removeAds')}  ${p}`));
      const restore: Button = new Button(this, cx, (y += 104), {
        w: bw, h: 88, text: t('restore'), size: 26,
        onClick: async () => {
          if (await restorePurchases()) this.scene.restart();
        },
      });
      layer.add([buy, restore]);
    }
    layer.add(new Button(this, cx, y + 116, { w: 260, h: 84, text: t('back'), kind: 'primary', onClick: () => layer.destroy() }));
  }
}
