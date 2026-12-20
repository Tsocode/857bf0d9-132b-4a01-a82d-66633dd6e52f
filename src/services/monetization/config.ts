const development = typeof __DEV__ !== 'undefined' && __DEV__;
const adsProductionRequested = process.env.EXPO_PUBLIC_ADS_PRODUCTION === 'true';
const purchasesProductionRequested = process.env.EXPO_PUBLIC_PURCHASES_PRODUCTION === 'true';
const productId = process.env.EXPO_PUBLIC_TALLYBLAST_PLUS_PRODUCT_ID ?? 'tallyblast_plus_lifetime';
const verificationUrl = process.env.EXPO_PUBLIC_IAP_VERIFICATION_URL ?? null;
const entitlementUrl = process.env.EXPO_PUBLIC_IAP_ENTITLEMENT_URL ?? null;
const rewardedAdUnitId = process.env.EXPO_PUBLIC_ADMOB_REWARDED_IOS ?? null;
const interstitialAdUnitId = process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL_IOS ?? null;
const androidRewardedAdUnitId = process.env.EXPO_PUBLIC_ADMOB_REWARDED_ANDROID ?? null;
const androidInterstitialAdUnitId = process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL_ANDROID ?? null;
const iosAdMobAppId = process.env.EXPO_PUBLIC_ADMOB_IOS_APP_ID ?? null;
const androidAdMobAppId = process.env.EXPO_PUBLIC_ADMOB_ANDROID_APP_ID ?? null;
const testIosAdMobAppId = 'ca-app-pub-3940256099942544~1458002511';
const testAndroidAdMobAppId = 'ca-app-pub-3940256099942544~3347511713';

export const monetizationConfig = {
  development,
  productionEnabled: adsProductionRequested || purchasesProductionRequested,
  adsEnabled: adsProductionRequested &&
    !!rewardedAdUnitId && !!interstitialAdUnitId && !!androidRewardedAdUnitId && !!androidInterstitialAdUnitId &&
    !!iosAdMobAppId && !!androidAdMobAppId &&
    iosAdMobAppId !== testIosAdMobAppId && androidAdMobAppId !== testAndroidAdMobAppId,
  purchasesEnabled: purchasesProductionRequested && !!verificationUrl && !!entitlementUrl,
  productId,
  verificationUrl,
  entitlementUrl,
  rewardedAdUnitId,
  interstitialAdUnitId,
  androidRewardedAdUnitId,
  androidInterstitialAdUnitId,
  iosAdMobAppId,
  androidAdMobAppId,
  rewardedHintsPerAttempt: 2,
  freeHintsPerAttempt: 3,
  interstitialEveryEligibleGames: 4,
  interstitialMinimumIntervalMs: 180_000,
  purchaseTimeoutMs: 120_000,
  adTimeoutMs: 45_000,
} as const;

export type ServiceStatus = 'unsupported' | 'disabled' | 'loading' | 'ready' | 'unavailable';
