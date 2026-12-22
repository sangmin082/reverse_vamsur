import {
  AdMob, AdmobConsentStatus, BannerAdPosition, BannerAdSize, InterstitialAdPluginEvents, RewardAdPluginEvents,
} from '@capacitor-community/admob';
import type { AdProvider } from './ads';

// AdMob 연동 (iOS 네이티브 빌드에서만 쓴다).
//
// 광고 단위 ID 는 빌드할 때 VITE_ADMOB_* 환경 변수로 넣는다. 없으면 Google 공식 테스트 ID 를 쓴다.
// 앱 ID(GADApplicationIdentifier)는 ios/App/App/Info.plist 에 있다.

const TEST_REWARDED = 'ca-app-pub-3940256099942544/1712485313';
const TEST_INTERSTITIAL = 'ca-app-pub-3940256099942544/4411468910';
const REWARDED_ID: string = import.meta.env.VITE_ADMOB_REWARDED_IOS || TEST_REWARDED;
const INTERSTITIAL_ID: string = import.meta.env.VITE_ADMOB_INTERSTITIAL_IOS || TEST_INTERSTITIAL;

const TEST_BANNER = 'ca-app-pub-3940256099942544/2934735716';
const BANNER_ID: string = import.meta.env.VITE_ADMOB_BANNER_IOS || TEST_BANNER;

let ready = false;
/** 배너: 원하는 상태와 지금 상태 */
let bannerWanted = false;
let bannerCreated = false;
let bannerVisible = false;

async function syncBanner() {
  if (!ready || bannerWanted === bannerVisible) return;
  const want = bannerWanted;
  try {
    if (want && !bannerCreated) {
      bannerCreated = true;
      await AdMob.showBanner({
        adId: BANNER_ID, adSize: BannerAdSize.ADAPTIVE_BANNER, position: BannerAdPosition.BOTTOM_CENTER, margin: 0,
      });
    } else if (want) await AdMob.resumeBanner();
    else await AdMob.hideBanner();
    bannerVisible = want;
  } catch {
    if (want) bannerCreated = false;
  }
  // 기다리는 동안 화면이 바뀌었으면 다시 맞춘다
  if (bannerWanted !== want) void syncBanner();
}
let rewardedLoaded = false;
let interstitialLoaded = false;

async function loadRewarded() {
  try {
    await AdMob.prepareRewardVideoAd({ adId: REWARDED_ID });
    rewardedLoaded = true;
  } catch {
    rewardedLoaded = false;
  }
}

async function loadInterstitial() {
  try {
    await AdMob.prepareInterstitial({ adId: INTERSTITIAL_ID });
    interstitialLoaded = true;
  } catch {
    interstitialLoaded = false;
  }
}

/**
 * 첫 실행 직후에 부른다. 순서가 중요하다(심사 기준):
 * 동의 창(유럽 등) → 추적 허용 팝업(ATT) → 광고 SDK 시작.
 */
export async function initAdMob() {
  try {
    const consent = await AdMob.requestConsentInfo();
    if (consent.isConsentFormAvailable && consent.status === AdmobConsentStatus.REQUIRED) {
      await AdMob.showConsentForm();
    }
  } catch {
    // 동의 정보를 못 받아도 계속한다
  }
  try {
    const { status } = await AdMob.trackingAuthorizationStatus();
    if (status === 'notDetermined') await AdMob.requestTrackingAuthorization();
  } catch {
    // 추적 허용을 묻지 못해도 계속한다
  }
  try {
    await AdMob.initialize();
    ready = true;
    void loadRewarded();
    void loadInterstitial();
    void syncBanner();
  } catch {
    ready = false;
  }
}

export const adMobProvider: AdProvider = {
  setBanner(on) {
    bannerWanted = on;
    void syncBanner();
  },

  async showRewarded() {
    if (!ready) return true;
    if (!rewardedLoaded) await loadRewarded();
    // 보여 줄 광고가 없으면 보상을 그냥 준다
    if (!rewardedLoaded) return true;
    rewardedLoaded = false;

    return new Promise<boolean>((resolve) => {
      let earned = false;
      let done = false;
      const handles: Promise<{ remove: () => Promise<void> }>[] = [];
      const finish = (result: boolean) => {
        if (done) return;
        done = true;
        for (const h of handles) void h.then((x) => x.remove()).catch(() => undefined);
        void loadRewarded();
        resolve(result);
      };
      handles.push(
        AdMob.addListener(RewardAdPluginEvents.Rewarded, () => (earned = true)),
        AdMob.addListener(RewardAdPluginEvents.Dismissed, () => finish(earned)),
        AdMob.addListener(RewardAdPluginEvents.FailedToShow, () => finish(true)),
      );
      AdMob.showRewardVideoAd()
        .then(() => (earned = true))
        .catch(() => finish(earned));
    });
  },

  async showInterstitial() {
    if (!ready) return;
    if (!interstitialLoaded) {
      void loadInterstitial();
      return;
    }
    interstitialLoaded = false;
    await new Promise<void>((resolve) => {
      let done = false;
      const handles: Promise<{ remove: () => Promise<void> }>[] = [];
      const finish = () => {
        if (done) return;
        done = true;
        for (const h of handles) void h.then((x) => x.remove()).catch(() => undefined);
        void loadInterstitial();
        resolve();
      };
      handles.push(
        AdMob.addListener(InterstitialAdPluginEvents.Dismissed, finish),
        AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, finish),
      );
      AdMob.showInterstitial().catch(finish);
    });
  },
};
