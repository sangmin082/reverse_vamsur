import { SCREEN } from '../config';
import { save } from '../save';

// 광고 서비스. 게임 코드는 이 인터페이스만 쓴다.
//
// 지금은 실제 광고 SDK(AdMob)가 붙어 있지 않다:
//  - 기본: 광고 없이 보상을 바로 준다 (전면 광고는 나오지 않는다).
//  - 주소에 ?fakeads=1 을 붙이면 가짜 광고 화면으로 흐름을 확인할 수 있다.
// AdMob 을 붙일 때는 AdProvider 구현을 하나 더 만들어 setAdProvider 로 넣으면 된다.

export type RewardedPlacement = 'extend' | 'double';

export interface AdProvider {
  /** 보상형 광고를 보여 주고, 끝까지 봤으면 true */
  showRewarded(placement: RewardedPlacement): Promise<boolean>;
  showInterstitial(): Promise<void>;
  /** 화면 아래 배너를 보이거나 숨긴다 */
  setBanner(on: boolean): void;
}

let provider: AdProvider | null = null;
let lastInterstitial = 0;

/** 전면 광고 최소 간격(ms)과 주기(판) */
const INTERSTITIAL_GAP = 180_000;
const INTERSTITIAL_EVERY = 3;
const INTERSTITIAL_FREE_RUNS = 3;

export function setAdProvider(p: AdProvider | null) {
  provider = p;
}

/** 보상 버튼에 "광고" 표시를 붙일지 */
export function rewardNeedsAd() {
  return provider !== null && !save.noAds;
}

export async function showRewarded(placement: RewardedPlacement): Promise<boolean> {
  if (!provider || save.noAds) return true;
  try {
    return await provider.showRewarded(placement);
  } catch {
    return false;
  }
}

/** 배너가 차지하는 높이(pt). 적응형 배너는 휴대폰에서 50~60pt 정도다. */
const BANNER_PT = 64;

/**
 * 메뉴 화면(로비, 강화)에서 켜고 전투에서 끈다.
 * 돌려주는 값: 화면 아래에 비워 둘 높이(게임 좌표). 배너가 없으면 0.
 */
export function setBanner(on: boolean): number {
  const show = on && provider !== null && !save.noAds;
  try {
    provider?.setBanner(show);
  } catch {
    // 배너 실패는 게임 진행을 막지 않는다
  }
  return show ? Math.round((BANNER_PT * SCREEN.w) / Math.max(320, window.innerWidth)) : 0;
}

/** 판이 끝나고 결과 화면을 떠날 때 부른다 */
export async function maybeShowInterstitial() {
  if (!provider || save.noAds) return;
  if (save.runs <= INTERSTITIAL_FREE_RUNS || save.runs % INTERSTITIAL_EVERY !== 0) return;
  if (Date.now() - lastInterstitial < INTERSTITIAL_GAP) return;
  lastInterstitial = Date.now();
  try {
    await provider.showInterstitial();
  } catch {
    // 광고 실패는 게임 진행을 막지 않는다
  }
}

/** 개발용 가짜 광고: 화면을 잠깐 덮었다가 닫는다 */
export function fakeAdProvider(label: string): AdProvider {
  const show = (ms: number) =>
    new Promise<void>((resolve) => {
      const el = document.createElement('div');
      el.textContent = label;
      el.style.cssText =
        'position:fixed;inset:0;z-index:99;display:flex;align-items:center;justify-content:center;' +
        'background:#111;color:#fff;font:600 28px sans-serif';
      document.body.appendChild(el);
      setTimeout(() => {
        el.remove();
        resolve();
      }, ms);
    });
  return {
    showRewarded: async () => {
      await show(1200);
      return true;
    },
    showInterstitial: () => show(900),
    setBanner(on) {
      let el = document.getElementById('fake-banner');
      if (on && !el) {
        el = document.createElement('div');
        el.id = 'fake-banner';
        el.textContent = `${label} (banner)`;
        el.style.cssText =
          'position:fixed;left:0;right:0;bottom:env(safe-area-inset-bottom);height:60px;z-index:98;display:flex;' +
          'align-items:center;justify-content:center;background:#ddd;color:#333;font:600 14px sans-serif';
        document.documentElement.appendChild(el);
      }
      if (!on) el?.remove();
    },
  };
}
