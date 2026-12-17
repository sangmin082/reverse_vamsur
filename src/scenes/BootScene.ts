import Phaser from 'phaser';
import { loadSave } from '../save';
import { fakeAdProvider, setAdProvider } from '../services/ads';
import { fakePurchaseProvider, setPurchaseProvider } from '../services/purchases';
import { unlockAudio } from '../services/sfx';
import { t } from '../i18n';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  async create() {
    const params = new URLSearchParams(location.search);
    if (params.get('fakeads')) setAdProvider(fakeAdProvider(t('adPlaying')));
    if (params.get('fakeiap')) setPurchaseProvider(fakePurchaseProvider());
    this.game.events.once(Phaser.Core.Events.DESTROY, () => undefined);
    window.addEventListener('pointerdown', unlockAudio, { passive: true });
    await loadSave();
    this.scene.start(params.get('scene') === 'game' ? 'game' : 'lobby');
  }
}
