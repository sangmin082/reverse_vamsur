import { persist, save } from '../save';

// 인앱결제 서비스. 상품 ID 는 scripts/asc.py 의 IAPS 와 같아야 한다.
//
// 지금은 실제 StoreKit 연동이 없다. 구매 버튼은 provider 가 있을 때만 보인다.
// 주소에 ?fakeiap=1 을 붙이면 가짜 구매로 흐름을 확인할 수 있다.

export const PRODUCT_NO_ADS = 'com.huntbeforedawn.game.no_ads';

export interface PurchaseProvider {
  /** 표시용 가격 (예: ₩5,500). 못 불러오면 null */
  price(productId: string): Promise<string | null>;
  purchase(productId: string): Promise<boolean>;
  /** 복원된 상품 ID 목록 */
  restore(): Promise<string[]>;
}

let provider: PurchaseProvider | null = null;

export function setPurchaseProvider(p: PurchaseProvider | null) {
  provider = p;
}

export const storeAvailable = () => provider !== null;

export async function noAdsPrice(): Promise<string | null> {
  try {
    return (await provider?.price(PRODUCT_NO_ADS)) ?? null;
  } catch {
    return null;
  }
}

function grantNoAds() {
  save.noAds = true;
  persist();
}

export async function buyNoAds(): Promise<boolean> {
  if (!provider) return false;
  try {
    const ok = await provider.purchase(PRODUCT_NO_ADS);
    if (ok) grantNoAds();
    return ok;
  } catch {
    return false;
  }
}

export async function restorePurchases(): Promise<boolean> {
  if (!provider) return false;
  try {
    const owned = await provider.restore();
    if (owned.includes(PRODUCT_NO_ADS)) grantNoAds();
    return save.noAds;
  } catch {
    return false;
  }
}

export function fakePurchaseProvider(): PurchaseProvider {
  let bought = false;
  return {
    price: async () => '₩5,500',
    purchase: async () => (bought = true),
    restore: async () => (bought ? [PRODUCT_NO_ADS] : []),
  };
}
