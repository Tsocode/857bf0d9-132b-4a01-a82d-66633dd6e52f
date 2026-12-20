import {
  AdsConsent,
  AdsConsentPrivacyOptionsRequirementStatus,
  AdEventType,
  InterstitialAd,
  MobileAds,
  RewardedAd,
  RewardedAdEventType,
} from 'react-native-google-mobile-ads';
import type { NativeConsentInfo, NativeRewardedAdOutcome } from './nativeAdSdk';

function consentInfo(value: { canRequestAds: boolean; privacyOptionsRequirementStatus: string }): NativeConsentInfo {
  return {
    canRequestAds: value.canRequestAds,
    privacyOptionsRequired:
      value.privacyOptionsRequirementStatus === AdsConsentPrivacyOptionsRequirementStatus.REQUIRED,
  };
}

export async function requestAdsConsent(): Promise<NativeConsentInfo> {
  await AdsConsent.requestInfoUpdate();
  return consentInfo(await AdsConsent.loadAndShowConsentFormIfRequired());
}

export async function readAdsConsent(): Promise<NativeConsentInfo> {
  return consentInfo(await AdsConsent.getConsentInfo());
}

export async function showAdsPrivacyOptions(): Promise<NativeConsentInfo> {
  const current = await AdsConsent.getConsentInfo();
  if (current.privacyOptionsRequirementStatus !== AdsConsentPrivacyOptionsRequirementStatus.REQUIRED) {
    return consentInfo(current);
  }
  return consentInfo(await AdsConsent.showPrivacyOptionsForm());
}

export async function initializeNativeAds(): Promise<void> {
  await MobileAds().initialize();
}

export async function showNativeRewardedAd(unitId: string, timeoutMs: number): Promise<NativeRewardedAdOutcome> {
  const ad = RewardedAd.createForAdRequest(unitId);
  return new Promise<NativeRewardedAdOutcome>((resolve, reject) => {
    let completed = false;
    let rewardEarned = false;
    const subscriptions: (() => void)[] = [];
    const finish = (result: NativeRewardedAdOutcome, failure?: Error) => {
      if (completed) return;
      completed = true;
      clearTimeout(timeout);
      subscriptions.forEach((unsubscribe) => unsubscribe());
      if (failure) reject(failure);
      else resolve(result);
    };
    const timeout = setTimeout(() => finish('unavailable'), timeoutMs);
    try {
      subscriptions.push(ad.addAdEventListener(AdEventType.LOADED, () => {
        ad.show().catch((failure: Error) => finish('unavailable', failure));
      }));
      subscriptions.push(ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
        if (completed || rewardEarned) return;
        rewardEarned = true;
        finish('earned');
      }));
      subscriptions.push(ad.addAdEventListener(AdEventType.CLOSED, () => finish('closed')));
      subscriptions.push(ad.addAdEventListener(AdEventType.ERROR, () => {
        finish('unavailable', new Error('The rewarded advertisement failed to load or display.'));
      }));
      ad.load();
    } catch (failure) {
      finish('unavailable', failure instanceof Error ? failure : new Error('Unable to request rewarded advertisement.'));
    }
  });
}

export async function showNativeInterstitialAd(unitId: string, timeoutMs: number): Promise<boolean> {
  const ad = InterstitialAd.createForAdRequest(unitId);
  return new Promise<boolean>((resolve, reject) => {
    let completed = false;
    let shown = false;
    const subscriptions: (() => void)[] = [];
    const finish = (result: boolean, failure?: Error) => {
      if (completed) return;
      completed = true;
      clearTimeout(timeout);
      subscriptions.forEach((unsubscribe) => unsubscribe());
      if (failure) reject(failure);
      else resolve(result);
    };
    const timeout = setTimeout(() => finish(false), timeoutMs);
    try {
      subscriptions.push(ad.addAdEventListener(AdEventType.LOADED, () => {
        shown = true;
        ad.show().then(() => finish(true)).catch((failure: Error) => finish(false, failure));
      }));
      subscriptions.push(ad.addAdEventListener(AdEventType.CLOSED, () => finish(shown)));
      subscriptions.push(ad.addAdEventListener(AdEventType.ERROR, () => {
        finish(false, new Error('The interstitial advertisement failed to load or display.'));
      }));
      ad.load();
    } catch (failure) {
      finish(false, failure instanceof Error ? failure : new Error('Unable to request interstitial advertisement.'));
    }
  });
}
