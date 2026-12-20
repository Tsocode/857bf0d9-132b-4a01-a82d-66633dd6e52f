export type NativeConsentInfo = {
  canRequestAds: boolean;
  privacyOptionsRequired: boolean;
};
export type NativeRewardedAdOutcome = 'earned' | 'closed' | 'unavailable';

export async function requestAdsConsent(): Promise<NativeConsentInfo> {
  return { canRequestAds: false, privacyOptionsRequired: false };
}

export async function readAdsConsent(): Promise<NativeConsentInfo> {
  return { canRequestAds: false, privacyOptionsRequired: false };
}

export async function showAdsPrivacyOptions(): Promise<NativeConsentInfo> {
  return { canRequestAds: false, privacyOptionsRequired: false };
}

export async function initializeNativeAds(): Promise<void> {}

export async function showNativeRewardedAd(_unitId: string, _timeoutMs: number): Promise<NativeRewardedAdOutcome> {
  return 'unavailable';
}

export async function showNativeInterstitialAd(_unitId: string, _timeoutMs: number): Promise<boolean> {
  return false;
}
