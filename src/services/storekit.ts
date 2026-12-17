import { NativePurchases, PURCHASE_TYPE } from '@capgo/native-purchases';
import type { PurchaseProvider } from './purchases';

// StoreKit 연동 (iOS 네이티브 빌드에서만 쓴다).

export const storeKitProvider: PurchaseProvider = {
  async price(productIdentifier) {
    const { product } = await NativePurchases.getProduct({ productIdentifier, productType: PURCHASE_TYPE.INAPP });
    return product?.priceString ?? null;
  },

  async purchase(productIdentifier) {
    const tx = await NativePurchases.purchaseProduct({
      productIdentifier,
      productType: PURCHASE_TYPE.INAPP,
      quantity: 1,
      isConsumable: false,
    });
    return tx.productIdentifier === productIdentifier;
  },

  async restore() {
    await NativePurchases.restorePurchases();
    return ownedProducts();
  },
};

/** 지금 보유 중인(환불되지 않은) 비소모성 상품 ID */
export async function ownedProducts(): Promise<string[]> {
  const { purchases } = await NativePurchases.getPurchases({
    productType: PURCHASE_TYPE.INAPP,
    onlyCurrentEntitlements: true,
  });
  return purchases.filter((p) => !p.revocationDate).map((p) => p.productIdentifier);
}
