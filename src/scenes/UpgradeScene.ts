import Phaser from 'phaser';
import { META, META_ORDER, MONSTERS, MONSTER_ORDER, MetaId, MonsterId, SCREEN, metaCost } from '../config';
import { StrKey, t } from '../i18n';
import { buyMeta, save, unlockMonster } from '../save';
import { sfx } from '../services/sfx';
import { drawMonster } from '../ui/draw';
import { Button, COLORS, label, panel } from '../ui/widgets';

const ROW_H = 104;

export class UpgradeScene extends Phaser.Scene {
  constructor() {
    super('upgrade');
  }

  create() {
    const W = SCREEN.w;
    (window as unknown as { __scene: Phaser.Scene }).__scene = this;
    this.add.rectangle(W / 2, SCREEN.h / 2, W, SCREEN.h, 0x15122a);
    new Button(this, 90, 60, { w: 130, h: 64, text: t('back'), size: 24, color: 0x2d2850, onClick: () => this.scene.start('lobby') });
    label(this, W / 2, 60, t('upgrades'), 38).setOrigin(0.5);
    label(this, W - 28, 60, `◆ ${save.souls}`, 30, '#7fe0ff').setOrigin(1, 0.5);

    let y = 120;
    for (const id of META_ORDER) {
      this.metaRow(id, y);
      y += ROW_H + 10;
    }
    y += 16;
    for (const id of MONSTER_ORDER) {
      if (!MONSTERS[id].unlockCost) continue;
      this.monsterRow(id, y);
      y += ROW_H + 10;
    }
  }

  private metaRow(id: MetaId, y: number) {
    const W = SCREEN.w;
    const level = save.meta[id];
    const def = META[id];
    const maxed = level >= def.max;
    panel(this, 24, y, W - 48, ROW_H);
    label(this, 48, y + 20, t(`meta.${id}` as StrKey), 27);
    const fmt = (n: number) => (id === 'startMana' ? `+${n}` : `+${Math.round(n * def.per * 100)}%`);
    const effect = maxed ? fmt(level) : `${fmt(level)}  →  ${fmt(level + 1)}`;
    label(this, 48, y + 62, `Lv ${level}/${def.max}    ${effect}`, 20, COLORS.dim);
    const cost = metaCost(id, level);
    new Button(this, W - 130, y + ROW_H / 2, {
      w: 170, h: 70, size: 26,
      text: maxed ? t('max') : `◆ ${cost}`,
      onClick: () => this.buy(() => buyMeta(id)),
    }).setEnabled(!maxed && save.souls >= cost);
  }

  private monsterRow(id: MonsterId, y: number) {
    const W = SCREEN.w;
    const def = MONSTERS[id];
    const owned = save.unlocked.includes(id);
    panel(this, 24, y, W - 48, ROW_H);
    const g = this.add.graphics();
    drawMonster(g, id, 78, y + ROW_H / 2 + 4, 20, def.color);
    label(this, 124, y + 20, t(`m.${id}` as StrKey), 27);
    label(this, 124, y + 62, t(`m.${id}.desc` as StrKey), 20, COLORS.dim);
    new Button(this, W - 130, y + ROW_H / 2, {
      w: 170, h: 70, size: 26,
      text: owned ? t('owned') : `◆ ${def.unlockCost}`,
      onClick: () => this.buy(() => unlockMonster(id)),
    }).setEnabled(!owned && save.souls >= (def.unlockCost ?? 0));
  }

  private buy(action: () => boolean) {
    if (action()) {
      sfx('levelup');
      this.scene.restart();
    }
  }
}
