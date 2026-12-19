import { useMemo } from 'react';
import { getAdsStatus } from '@/src/services/monetization/ads';
import { getConsentStatus } from '@/src/services/monetization/consent';
import { getAdRemovalEntitlement } from '@/src/services/monetization/entitlements';
import { getPurchasesStatus } from '@/src/services/monetization/purchases';

export function useMonetization() {
  return useMemo(() => ({
    ads: getAdsStatus(),
    consent: getConsentStatus(),
    purchases: getPurchasesStatus(),
    adRemoval: getAdRemovalEntitlement(),
  }), []);
}
