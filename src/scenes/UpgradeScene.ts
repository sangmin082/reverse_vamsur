import Phaser from 'phaser';
import { META, META_ORDER, MONSTERS, MONSTER_ORDER, MetaId, MonsterId, SCREEN, metaCost } from '../config';
import { StrKey, t } from '../i18n';
import { buyMeta, save, unlockMonster } from '../save';
import { sfx } from '../services/sfx';
import { Button, COLORS, art, counter, label, panel, setupCamera } from '../ui/widgets';

const ROW_H = 108;
const META_ICON: Record<MetaId, string> = {
  startMana: 'ic_mana', regen: 'ic_clock', hp: 'm_brute', damage: 'ic_frenzy', souls: 'ic_soul',
};

export class UpgradeScene extends Phaser.Scene {
  constructor() {
    super('upgrade');
  }

  create() {
    const W = SCREEN.w;
    setupCamera(this);
    (window as unknown as { __scene: Phaser.Scene }).__scene = this;
    this.add.image(0, SCREEN.h, 'bg_lobby').setOrigin(0, 1).setDisplaySize(W, 1600);
    this.add.rectangle(W / 2, SCREEN.h / 2, W, SCREEN.h, 0x120d22, 0.72);
    new Button(this, 96, 64, { w: 140, h: 70, text: t('back'), size: 25, color: COLORS.secondary, onClick: () => this.scene.start('lobby') });
    label(this, W / 2, 62, t('upgrades'), 42, '#ffe27a', true).setOrigin(0.5).setStroke('#1e1430', 8);
    counter(this, W - 28, 62, 'ic_soul', save.souls, 30);

    let y = 132;
    for (const id of META_ORDER) {
      this.metaRow(id, y);
      y += ROW_H + 12;
    }
    y += 14;
    for (const id of MONSTER_ORDER) {
      if (!MONSTERS[id].unlockCost) continue;
      this.monsterRow(id, y);
      y += ROW_H + 12;
    }
  }

  private costButton(y: number, text: string, enabled: boolean, priced: boolean, onClick: () => void) {
    new Button(this, SCREEN.w - 132, y + ROW_H / 2, {
      w: 176, h: 76, size: 27, text, icon: priced ? 'ic_soul' : undefined, color: COLORS.green, onClick,
    }).setEnabled(enabled);
  }

  private metaRow(id: MetaId, y: number) {
    const W = SCREEN.w;
    const level = save.meta[id];
    const def = META[id];
    const maxed = level >= def.max;
    panel(this, 24, y, W - 48, ROW_H);
    art(this, 78, y + ROW_H / 2, META_ICON[id], 60);
    label(this, 124, y + 18, t(`meta.${id}` as StrKey), 28);
    const fmt = (n: number) => (id === 'startMana' ? `+${n}` : `+${Math.round(n * def.per * 100)}%`);
    const effect = maxed ? fmt(level) : `${fmt(level)} → ${fmt(level + 1)}`;
    label(this, 124, y + 62, `Lv ${level}/${def.max}   ${effect}`, 20, COLORS.dim);
    const cost = metaCost(id, level);
    this.costButton(y, maxed ? t('max') : String(cost), !maxed && save.souls >= cost, !maxed, () => this.buy(() => buyMeta(id)));
  }

  private monsterRow(id: MonsterId, y: number) {
    const W = SCREEN.w;
    const def = MONSTERS[id];
    const owned = save.unlocked.includes(id);
    panel(this, 24, y, W - 48, ROW_H);
    art(this, 78, y + ROW_H / 2, `m_${id}`, 76);
    label(this, 124, y + 18, t(`m.${id}` as StrKey), 28);
    label(this, 124, y + 62, t(`m.${id}.desc` as StrKey), 20, COLORS.dim);
    this.costButton(y, owned ? t('owned') : String(def.unlockCost), !owned && save.souls >= (def.unlockCost ?? 0), !owned,
      () => this.buy(() => unlockMonster(id)));
  }

  private buy(action: () => boolean) {
    if (action()) {
      sfx('levelup');
      this.scene.restart();
    }
  }
}
