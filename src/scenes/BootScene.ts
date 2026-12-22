import '@fontsource/noto-sans-kr/korean-700.css';
import '@fontsource/noto-sans-kr/latin-700.css';
import '@fontsource/black-han-sans/index.css';
import { Capacitor } from '@capacitor/core';
import Phaser from 'phaser';
import { allStrings, t } from '../i18n';
import { loadSave, persist, save } from '../save';
import { adMobProvider, initAdMob } from '../services/admob';
import { fakeAdProvider, setAdProvider } from '../services/ads';
import { PRODUCT_NO_ADS, fakePurchaseProvider, setPurchaseProvider } from '../services/purchases';
import { unlockAudio } from '../services/sfx';
import { ownedProducts, storeKitProvider } from '../services/storekit';
import { RES } from '../ui/widgets';

/** 텍스처 이름 → 그릴 크기(게임 좌표). 실제 래스터 크기는 RES 배. */
const ART: Record<string, [number, number]> = {
  m_bats_a: [96, 96], m_bats_b: [96, 96], m_brute: [128, 128], m_mage: [128, 128], m_bomber: [128, 128], m_totem: [128, 128],
  m_brute_b: [128, 128], m_mage_b: [128, 128], m_bomber_b: [128, 128],
  h_knight: [160, 160], h_ranger: [160, 160], h_priest: [160, 160],
  h_knight_b: [160, 160], h_ranger_b: [160, 160], h_priest_b: [160, 160],
  fx_shadow: [128, 64], fx_gem: [32, 32], fx_bolt: [48, 42], fx_hex: [40, 40], fx_blade: [40, 40],
  fx_aura: [256, 256], fx_ward: [512, 512], fx_sigil: [160, 160], fx_bind: [128, 128], fx_boom: [160, 160], fx_dot: [16, 16],
  ic_soul: [64, 64], ic_mana: [64, 64], ic_bind: [64, 64], ic_frenzy: [64, 64], ic_pact: [80, 80], ic_dawn: [48, 48], ic_regen: [64, 64],
  bg_field: [720, 1200], bg_lobby: [720, 1600],
};

export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload() {
    for (const [key, [w, h]] of Object.entries(ART)) {
      this.load.svg(key, `art/${key}.svg`, { width: w * RES, height: h * RES });
    }
  }

  async create() {
    const params = new URLSearchParams(location.search);
    if (params.get('fakeads')) setAdProvider(fakeAdProvider(t('adPlaying')));
    if (params.get('fakeiap')) setPurchaseProvider(fakePurchaseProvider());
    window.addEventListener('pointerdown', unlockAudio, { passive: true });

    // 캔버스 글자는 글꼴이 준비된 뒤에 그려야 한다. 쓰는 글자만 골라 받는다.
    const text = allStrings() + '0123456789◀▶✓×+-/%.:…';
    await Promise.all([
      document.fonts.load('700 24px "Noto Sans KR"', text),
      document.fonts.load('24px "Black Han Sans"', text),
      loadSave(),
    ]).catch(() => undefined);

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
