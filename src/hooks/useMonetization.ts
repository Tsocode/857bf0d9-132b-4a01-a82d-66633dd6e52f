import { useEffect, useState } from 'react';
import { getAdsStatus } from '@/src/services/monetization/ads';
import { getConsentStatus, refreshConsentSnapshot } from '@/src/services/monetization/consent';
import { getAdRemovalEntitlement } from '@/src/services/monetization/entitlements';
import { getLocalizedPurchasePrice, getPurchasesStatus, initializePurchases, subscribePurchaseStatus } from '@/src/services/monetization/purchases';

export function useMonetization() {
  const [snapshot, setSnapshot] = useState(() => ({
    ads: getAdsStatus(),
    consent: getConsentStatus(),
    purchases: getPurchasesStatus(),
    adRemoval: getAdRemovalEntitlement(),
    localizedPrice: getLocalizedPurchasePrice(),
  }));

  useEffect(() => {
    let active = true;
    const unsubscribe = subscribePurchaseStatus((purchases) => {
      if (active) {
        setSnapshot({
          ads: getAdsStatus(),
          consent: getConsentStatus(),
          purchases,
          adRemoval: getAdRemovalEntitlement(),
          localizedPrice: getLocalizedPurchasePrice(),
        });
      }
    });
    Promise.all([refreshConsentSnapshot(), initializePurchases()]).then(([, purchase]) => {
      if (!active) return;
      setSnapshot({
        ads: getAdsStatus(),
        consent: getConsentStatus(),
        purchases: purchase.status,
        adRemoval: getAdRemovalEntitlement(),
        localizedPrice: purchase.localizedPrice,
      });
    }).catch((failure) => {
      console.error('Unable to load monetization status', failure);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return snapshot;
}
