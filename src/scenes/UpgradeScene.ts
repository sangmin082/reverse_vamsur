import { setBanner } from '../services/ads';
import Phaser from 'phaser';
import { META, META_ORDER, MONSTERS, MONSTER_ORDER, MetaId, MonsterId, SCREEN, metaCost } from '../config';
import { StrKey, t } from '../i18n';
import { buyMeta, save, unlockMonster } from '../save';
import { sfx } from '../services/sfx';
import { Button, COLORS, TEXT, art, counter, label, setupCamera } from '../ui/widgets';

const ROW_H = 112;
const META_ICON: Record<MetaId, string> = {
  startMana: 'ic_mana', regen: 'ic_regen', hp: 'm_brute', damage: 'ic_frenzy', souls: 'ic_soul',
};

export class UpgradeScene extends Phaser.Scene {
  private lines!: Phaser.GameObjects.Graphics;

  constructor() {
    super('upgrade');
  }

  create() {
    const W = SCREEN.w;
    setupCamera(this);
    setBanner(true);
    (window as unknown as { __scene: Phaser.Scene }).__scene = this;
    this.add.rectangle(W / 2, SCREEN.h / 2, W, SCREEN.h, COLORS.bg);
    this.lines = this.add.graphics();
    new Button(this, 76, 64, { w: 88, h: 72, text: '‹', size: 44, onClick: () => this.scene.start('lobby') });
    label(this, 140, 64, t('upgrades'), 44, TEXT.cream, true).setOrigin(0, 0.5);
    counter(this, W - 32, 64, 'ic_soul', save.souls, 34);

    let y = 132;
    for (const id of META_ORDER) {
      this.metaRow(id, y);
      y += ROW_H;
    }
    y += 28;
    for (const id of MONSTER_ORDER) {
      if (!MONSTERS[id].unlockCost) continue;
      this.monsterRow(id, y);
      y += ROW_H;
    }
  }

  /** 줄 하나: 아이콘, 이름, 설명, 오른쪽 가격 버튼. 줄 사이는 얇은 선으로 나눈다. */
  private row(y: number, icon: string, iconSize: number, name: string, detail: string, price: string, priced: boolean, enabled: boolean, onClick: () => void) {
    const W = SCREEN.w;
    this.lines.fillStyle(COLORS.panel, 1);
    this.lines.fillRect(32, y + ROW_H - 1, W - 64, 2);
    this.lines.fillStyle(COLORS.field, 1);
    this.lines.fillCircle(76, y + ROW_H / 2, 40);
    art(this, 76, y + ROW_H / 2, icon, iconSize);
    label(this, 136, y + 22, name, 27);
    label(this, 136, y + 62, detail, 20, TEXT.dim);
    new Button(this, W - 32 - 82, y + ROW_H / 2, {
      w: 164, h: 68, size: 25, text: price, icon: priced ? 'ic_soul' : undefined, kind: priced ? 'reward' : 'plain', onClick,
    }).setEnabled(enabled);
  }

  private metaRow(id: MetaId, y: number) {
    const level = save.meta[id];
    const def = META[id];
    const maxed = level >= def.max;
    const fmt = (n: number) => (id === 'startMana' ? `+${n}` : `+${Math.round(n * def.per * 100)}%`);
    const effect = maxed ? fmt(level) : `${fmt(level)} → ${fmt(level + 1)}`;
    const cost = metaCost(id, level);
    this.row(y, META_ICON[id], id === 'hp' ? 62 : 46, t(`meta.${id}` as StrKey), `Lv ${level}/${def.max}   ${effect}`,
      maxed ? t('max') : String(cost), !maxed, !maxed && save.souls >= cost, () => this.buy(() => buyMeta(id)));
  }

  private monsterRow(id: MonsterId, y: number) {
    const def = MONSTERS[id];
    const owned = save.unlocked.includes(id);
    this.row(y, `m_${id}`, 62, t(`m.${id}` as StrKey), t(`m.${id}.desc` as StrKey),
      owned ? t('owned') : String(def.unlockCost), !owned, !owned && save.souls >= (def.unlockCost ?? 0), () => this.buy(() => unlockMonster(id)));
  }

  private buy(action: () => boolean) {
    if (action()) {
      sfx('levelup');
      this.scene.restart();
    }
  }
}
