import Phaser from 'phaser';
import { SCREEN, heroForStage } from '../config';
import { StrKey, t } from '../i18n';
import { persist, save } from '../save';
import { buyNoAds, noAdsPrice, restorePurchases, storeAvailable } from '../services/purchases';
import { drawHero } from '../ui/draw';
import { Button, COLORS, dimmer, label, panel } from '../ui/widgets';

export class LobbyScene extends Phaser.Scene {
  private stageText!: Phaser.GameObjects.Text;
  private heroName!: Phaser.GameObjects.Text;
  private heroDesc!: Phaser.GameObjects.Text;
  private clearedText!: Phaser.GameObjects.Text;
  private heroArt!: Phaser.GameObjects.Graphics;
  private prevBtn!: Button;
  private nextBtn!: Button;
  private panelY = 0;

  constructor() {
    super('lobby');
  }

  create() {
    const W = SCREEN.w;
    const H = SCREEN.h;
    const cx = W / 2;
    (window as unknown as { __scene: Phaser.Scene }).__scene = this;

    // 배경: 밤하늘
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x15122a, 0x15122a, 0x2c1f3d, 0x2c1f3d, 1);
    bg.fillRect(0, 0, W, H);
    const rnd = new Phaser.Math.RandomDataGenerator(['stars']);
    for (let i = 0; i < 70; i++) {
      bg.fillStyle(0xffffff, rnd.realInRange(0.15, 0.7));
      bg.fillCircle(rnd.between(0, W), rnd.between(0, H * 0.7), rnd.realInRange(1, 2.4));
    }

    label(this, W - 28, 34, `◆ ${save.souls}`, 30, '#7fe0ff').setOrigin(1, 0);
    label(this, cx, 170, t('title'), 60, '#ffe27a').setOrigin(0.5);
    label(this, cx, 232, t('subtitle'), 24, COLORS.dim).setOrigin(0.5);

    // 스테이지 선택
    const py = (this.panelY = Math.round(H * 0.27));
    panel(this, 60, py, W - 120, 400);
    this.stageText = label(this, cx, py + 48, '', 40).setOrigin(0.5);
    this.clearedText = label(this, cx, py + 92, '', 20, '#7be07b').setOrigin(0.5);
    this.heroArt = this.add.graphics();
    this.heroName = label(this, cx, py + 286, '', 30).setOrigin(0.5);
    this.heroDesc = label(this, cx, py + 334, '', 21, COLORS.dim).setOrigin(0.5).setAlign('center')
      .setWordWrapWidth(W - 180);
    this.prevBtn = new Button(this, 120, py + 190, { w: 76, h: 96, text: '◀', color: 0x2d2850, onClick: () => this.changeStage(-1) });
    this.nextBtn = new Button(this, W - 120, py + 190, { w: 76, h: 96, text: '▶', color: 0x2d2850, onClick: () => this.changeStage(1) });

    new Button(this, cx, py + 490, { w: 500, h: 116, text: t('start'), size: 40, onClick: () => this.scene.start('game') });
    new Button(this, cx - 130, py + 620, { w: 240, h: 84, text: t('upgrades'), color: 0x2d2850, onClick: () => this.scene.start('upgrade') });
    new Button(this, cx + 130, py + 620, { w: 240, h: 84, text: t('settings'), color: 0x2d2850, onClick: () => this.openSettings() });

    if (save.runs === 0) {
      label(this, cx, py + 740, t('howto'), 21, '#d9d4f0').setOrigin(0.5, 0).setAlign('center').setLineSpacing(8)
        .setWordWrapWidth(W - 80);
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
    this.clearedText.setText(save.stage <= save.maxStage ? '✓' : '');
    this.heroName.setText(t(`hero.${def.id}` as StrKey));
    this.heroDesc.setText(t(`hero.${def.id}.desc` as StrKey));
    this.heroArt.clear();
    drawHero(this.heroArt, def.id, SCREEN.w / 2, this.panelY + 200, 52, def.color);
    this.prevBtn.setEnabled(save.stage > 1);
    this.nextBtn.setEnabled(save.stage <= save.maxStage);
  }

  private openSettings() {
    const W = SCREEN.w;
    const H = SCREEN.h;
    const cx = W / 2;
    const layer = this.add.container(0, 0).setDepth(20);
    const rows = storeAvailable() ? 4 : 2;
    const ph = 200 + rows * 104 + 110;
    const py = (H - ph) / 2;
    layer.add([dimmer(this, W, H), panel(this, 70, py, W - 140, ph), label(this, cx, py + 56, t('settings'), 38).setOrigin(0.5)]);

    const toggle = (y: number, key: 'sound' | 'haptics') => {
      const text = () => `${t(key)}: ${save[key] ? t('on') : t('off')}`;
      const b: Button = new Button(this, cx, y, {
        w: 440, h: 84, text: text(), color: 0x2d2850,
        onClick: () => {
          save[key] = !save[key];
          persist();
          b.setLabel(text());
        },
      });
      layer.add(b);
    };
    let y = py + 150;
    toggle(y, 'sound');
    toggle((y += 104), 'haptics');

    if (storeAvailable()) {
      const buy: Button = new Button(this, cx, (y += 104), {
        w: 440, h: 84, text: save.noAds ? `${t('removeAds')} ✓` : t('removeAds'), sub: save.noAds ? t('purchased') : t('removeAdsDesc'),
        size: 26,
        onClick: async () => {
          if (await buyNoAds()) buy.setLabel(`${t('removeAds')} ✓`, t('purchased')).setEnabled(false);
        },
      });
      buy.setEnabled(!save.noAds);
      if (!save.noAds) void noAdsPrice().then((p) => p && buy.active && buy.setLabel(`${t('removeAds')}  ${p}`));
      const restore: Button = new Button(this, cx, (y += 104), {
        w: 440, h: 84, text: t('restore'), color: 0x2d2850, size: 26,
        onClick: async () => {
          if (await restorePurchases()) buy.setLabel(`${t('removeAds')} ✓`, t('purchased')).setEnabled(false);
        },
      });
      layer.add([buy, restore]);
    }
    layer.add(new Button(this, cx, y + 124, { w: 300, h: 84, text: t('back'), onClick: () => layer.destroy() }));
  }
}
