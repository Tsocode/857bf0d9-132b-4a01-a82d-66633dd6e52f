import { Platform } from 'react-native';
import { monetizationConfig, type ServiceStatus } from './config';
import { isInterstitialEligible, type InterstitialContext } from './policy';
import { canRequestAds } from './consent';
import { showNativeInterstitialAd, showNativeRewardedAd } from './nativeAdSdk';

export { isInterstitialEligible } from './policy';

let rewardedRequestActive = false;
let interstitialRequestActive = false;
let rewardSequence = 0;
const usedRewardEvents = new Set<string>();

export function getAdsStatus(): ServiceStatus {
  if (Platform.OS === 'web') return 'unsupported';
  if (!monetizationConfig.development && !monetizationConfig.adsEnabled) return 'disabled';
  return canRequestAds() ? 'ready' : 'disabled';
}

export type RewardedHintResult = {
  status: 'unsupported' | 'disabled' | 'unavailable' | 'ready';
  rewardEarned: boolean;
  rewardEventId: string | null;
  attemptId: string;
};

function getAdUnitId(kind: 'rewarded' | 'interstitial'): string | null {
  if (monetizationConfig.development) {
    return Platform.OS === 'ios'
      ? kind === 'rewarded'
        ? 'ca-app-pub-3940256099942544/1712485313'
        : 'ca-app-pub-3940256099942544/4411468910'
      : kind === 'rewarded'
        ? 'ca-app-pub-3940256099942544/5224354917'
        : 'ca-app-pub-3940256099942544/1033173712';
  }
  return Platform.OS === 'ios'
    ? kind === 'rewarded' ? monetizationConfig.rewardedAdUnitId : monetizationConfig.interstitialAdUnitId
    : kind === 'rewarded' ? monetizationConfig.androidRewardedAdUnitId : monetizationConfig.androidInterstitialAdUnitId;
}

export async function showRewardedHint(attemptId: string): Promise<RewardedHintResult> {
  const status = getAdsStatus();
  const empty = (resultStatus: RewardedHintResult['status']): RewardedHintResult => ({
    status: resultStatus, rewardEarned: false, rewardEventId: null, attemptId,
  });
  if (status === 'unsupported') return empty('unsupported');
  if (status !== 'ready' || !attemptId) return empty('disabled');
  if (rewardedRequestActive) return empty('unavailable');
  const adUnitId = getAdUnitId('rewarded');
  if (!adUnitId) return empty('disabled');

  rewardedRequestActive = true;
  try {
    const rewardOutcome = await showNativeRewardedAd(adUnitId, monetizationConfig.adTimeoutMs);
    if (rewardOutcome === 'closed') return empty('ready');
    if (rewardOutcome !== 'earned') return empty('unavailable');
    const rewardEventId = `${attemptId}:${Date.now()}:${++rewardSequence}`;
    if (usedRewardEvents.has(rewardEventId)) return empty('unavailable');
    usedRewardEvents.add(rewardEventId);
    if (usedRewardEvents.size > 512) usedRewardEvents.clear();
    return { status: 'ready', rewardEarned: true, rewardEventId, attemptId };
  } catch (failure) {
    console.warn('Unable to show rewarded advertisement', failure);
    return empty('unavailable');
  } finally {
    rewardedRequestActive = false;
  }
}

export async function showInterstitial(context: InterstitialContext): Promise<{ status: 'unsupported' | 'disabled' | 'unavailable' | 'ready'; shown: boolean }> {
  const status = getAdsStatus();
  if (status === 'unsupported') return { status, shown: false };
  if (status !== 'ready' || !isInterstitialEligible(context)) return { status: 'disabled', shown: false };
  const adUnitId = getAdUnitId('interstitial');
  if (!adUnitId) return { status: 'disabled', shown: false };
  if (interstitialRequestActive) return { status: 'unavailable', shown: false };
  interstitialRequestActive = true;
  try {
    const shown = await showNativeInterstitialAd(adUnitId, monetizationConfig.adTimeoutMs);
    return { status: shown ? 'ready' : 'unavailable', shown };
  } catch (failure) {
    console.warn('Unable to show interstitial advertisement', failure);
    return { status: 'unavailable', shown: false };
  } finally {
    interstitialRequestActive = false;
  }
}
