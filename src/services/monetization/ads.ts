import { Platform } from 'react-native';
import { monetizationConfig, type ServiceStatus } from './config';
import { isInterstitialEligible, type InterstitialContext } from './policy';

export { isInterstitialEligible } from './policy';

export function getAdsStatus(): ServiceStatus {
  if (Platform.OS === 'web') return 'unsupported';
  return monetizationConfig.adsEnabled ? 'unavailable' : 'disabled';
}

export async function showRewardedHint(): Promise<{ status: 'unsupported' | 'disabled' | 'unavailable'; rewardEarned: boolean; rewardEventId: string | null }> {
  const status = getAdsStatus();
  return {
    status: status === 'unsupported' ? 'unsupported' : status === 'disabled' ? 'disabled' : 'unavailable',
    rewardEarned: false,
    rewardEventId: null,
  };
}

export async function showInterstitial(context: InterstitialContext): Promise<{ status: 'unsupported' | 'disabled' | 'unavailable' }> {
  const status = getAdsStatus();
  if (status === 'unsupported') return { status };
  if (!monetizationConfig.adsEnabled || !isInterstitialEligible(context)) return { status: 'disabled' };
  return { status: 'unavailable' };
}
