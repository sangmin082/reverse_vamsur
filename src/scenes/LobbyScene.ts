import Phaser from 'phaser';
import { SCREEN, heroForStage } from '../config';
import { StrKey, t } from '../i18n';
import { persist, save } from '../save';
import { buyNoAds, noAdsPrice, restorePurchases, storeAvailable } from '../services/purchases';
import { Button, COLORS, art, counter, dimmer, fit, label, panel, setupCamera } from '../ui/widgets';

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
    const H = SCREEN.h;
    const cx = W / 2;
    setupCamera(this);
    (window as unknown as { __scene: Phaser.Scene }).__scene = this;

    // 배경: 아래(언덕)를 화면 아래에 맞춘다
    this.add.image(0, H, 'bg_lobby').setOrigin(0, 1).setDisplaySize(W, 1600);

    counter(this, W - 28, 52, 'ic_soul', save.souls, 32);

    // 제목
    const title = label(this, cx, 176, t('title'), t('title').length > 12 ? 62 : 76, '#ffe27a', true).setOrigin(0.5);
    title.setStroke('#1e1430', 12).setShadow(0, 7, '#1e1430', 0, true, true);
    label(this, cx, 252, t('subtitle'), 25, '#e6dcff').setOrigin(0.5).setShadow(0, 2, '#1e1430', 0, false, true);
    this.tweens.add({ targets: title, y: 170, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    // 스테이지 선택
    const py = Math.round(H * 0.25);
    panel(this, 60, py, W - 120, 420, COLORS.panel, 0.9);
    this.stageText = label(this, cx, py + 50, '', 42).setOrigin(0.5);
    this.cleared = label(this, cx + 150, py + 50, '✓', 34, '#7be07b').setOrigin(0.5);
    art(this, cx, py + 262, 'fx_shadow', 150);
    this.heroArt = this.add.image(cx, py + 186, 'h_knight');
    this.tweens.add({ targets: this.heroArt, y: py + 178, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.heroName = label(this, cx, py + 310, '', 32, '#ffe27a').setOrigin(0.5);
    this.heroDesc = label(this, cx, py + 362, '', 21, COLORS.dim).setOrigin(0.5).setAlign('center').setWordWrapWidth(W - 180);
    this.prevBtn = new Button(this, 124, py + 190, { w: 76, h: 100, text: '◀', color: COLORS.secondary, onClick: () => this.changeStage(-1) });
    this.nextBtn = new Button(this, W - 124, py + 190, { w: 76, h: 100, text: '▶', color: COLORS.secondary, onClick: () => this.changeStage(1) });

    new Button(this, cx, py + 510, { w: 500, h: 120, text: t('start'), size: 44, onClick: () => this.scene.start('game') });
    new Button(this, cx - 130, py + 640, { w: 240, h: 88, text: t('upgrades'), color: COLORS.secondary, onClick: () => this.scene.start('upgrade') });
    new Button(this, cx + 130, py + 640, { w: 240, h: 88, text: t('settings'), color: COLORS.secondary, onClick: () => this.openSettings() });

    // 언덕 위의 내 군단
    const baseY = Math.max(py + 780, H - 150);
    const crew: [string, number, number][] = [['m_brute', 110, 150], ['m_mage', 250, 116], ['m_bats_a', 380, 84], ['m_bomber', 500, 104], ['m_totem', 620, 130]];
    crew.forEach(([key, x, size], i) => {
      const owned = i < 3 || save.unlocked.includes(key.slice(2) as never);
      art(this, x, baseY + 52, 'fx_shadow', size * 0.9).setAlpha(0.7);
      const img = art(this, x, baseY + (key === 'm_bats_a' ? -40 : 0), key, size);
      if (!owned) img.setTintFill(0x241634);
      this.tweens.add({ targets: img, y: img.y - 8, duration: 700 + i * 130, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    });

    if (save.runs === 0) {
      const ty = py + 716;
      if (baseY - ty > 190) {
        label(this, cx, ty, t('howto'), 21, '#e6dcff').setOrigin(0.5, 0).setAlign('center').setLineSpacing(6)
          .setWordWrapWidth(W - 80).setShadow(0, 2, '#1e1430', 0, false, true);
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
    this.cleared.setVisible(save.stage <= save.maxStage).setX(SCREEN.w / 2 + this.stageText.width / 2 + 30);
    this.heroName.setText(t(`hero.${def.id}` as StrKey));
    this.heroDesc.setText(t(`hero.${def.id}.desc` as StrKey));
    fit(this.heroArt.setTexture(`h_${def.id}`), 170);
    this.prevBtn.setEnabled(save.stage > 1);
    this.nextBtn.setEnabled(save.stage <= save.maxStage);
  }

  private openSettings() {
    const W = SCREEN.w;
    const H = SCREEN.h;
    const cx = W / 2;
    const layer = this.add.container(0, 0).setDepth(20);
    const rows = storeAvailable() ? 4 : 2;
    const ph = 130 + rows * 108 + 130;
    const py = (H - ph) / 2;
    layer.add([dimmer(this, W, H), panel(this, 70, py, W - 140, ph), label(this, cx, py + 62, t('settings'), 40).setOrigin(0.5)]);

    const toggle = (y: number, key: 'sound' | 'haptics') => {
      const text = () => `${t(key)}: ${save[key] ? t('on') : t('off')}`;
      const b: Button = new Button(this, cx, y, {
        w: 440, h: 88, text: text(), color: COLORS.secondary,
        onClick: () => {
          save[key] = !save[key];
          persist();
          b.setLabel(text());
        },
      });
      layer.add(b);
    };
    let y = py + 160;
    toggle(y, 'sound');
    toggle((y += 108), 'haptics');

    if (storeAvailable()) {
      const buy: Button = new Button(this, cx, (y += 108), {
        w: 440, h: 92, text: save.noAds ? `${t('removeAds')} ✓` : t('removeAds'), sub: save.noAds ? t('purchased') : t('removeAdsDesc'),
        size: 26, color: COLORS.green,
        onClick: async () => {
          if (await buyNoAds()) buy.setLabel(`${t('removeAds')} ✓`, t('purchased')).setEnabled(false);
        },
      });
      buy.setEnabled(!save.noAds);
      if (!save.noAds) void noAdsPrice().then((p) => p && buy.active && buy.setLabel(`${t('removeAds')}  ${p}`));
      const restore: Button = new Button(this, cx, (y += 108), {
        w: 440, h: 88, text: t('restore'), color: COLORS.secondary, size: 26,
        onClick: async () => {
          if (await restorePurchases()) buy.setLabel(`${t('removeAds')} ✓`, t('purchased')).setEnabled(false);
        },
      });
      layer.add([buy, restore]);
    }
    layer.add(new Button(this, cx, y + 124, { w: 300, h: 88, text: t('back'), onClick: () => layer.destroy() }));
  }
}
