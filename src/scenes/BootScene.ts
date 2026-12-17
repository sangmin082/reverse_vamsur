import { Capacitor } from '@capacitor/core';
import Phaser from 'phaser';
import { loadSave, persist, save } from '../save';
import { adMobProvider, initAdMob } from '../services/admob';
import { fakeAdProvider, setAdProvider } from '../services/ads';
import { PRODUCT_NO_ADS, fakePurchaseProvider, setPurchaseProvider } from '../services/purchases';
import { ownedProducts, storeKitProvider } from '../services/storekit';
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
    window.addEventListener('pointerdown', unlockAudio, { passive: true });
    await loadSave();

    if (Capacitor.isNativePlatform()) {
      setAdProvider(adMobProvider);
      setPurchaseProvider(storeKitProvider);
      // 추적 허용 팝업은 첫 화면에서 바로 묻는다. 게임 시작을 막지는 않는다.
      void initAdMob();
      // 다른 기기에서 산 광고 제거를 반영한다
      void ownedProducts()
        .then((owned) => {
          if (owned.includes(PRODUCT_NO_ADS) && !save.noAds) {
            save.noAds = true;
            persist();
          }
        })
        .catch(() => undefined);
    }
    this.scene.start(params.get('scene') === 'game' ? 'game' : 'lobby');
  }
}
