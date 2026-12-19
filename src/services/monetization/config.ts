export const monetizationConfig = {
  productionEnabled: false,
  adsEnabled: false,
  purchasesEnabled: false,
  adRemovalProductId: null,
  androidAppId: null,
  iosAppId: null,
  rewardedAdUnitId: null,
  interstitialAdUnitId: null,
  rewardedHintsPerAttempt: 2,
  freeHintsPerAttempt: 3,
  interstitialEveryEligibleGames: 4,
  interstitialMinimumIntervalMs: 180_000,
} as const;

export type ServiceStatus = 'unsupported' | 'disabled' | 'loading' | 'ready' | 'unavailable';
