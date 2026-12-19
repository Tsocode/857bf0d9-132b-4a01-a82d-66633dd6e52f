import { monetizationConfig } from './config';

export type InterstitialContext = {
  completedEligibleGames: number;
  firstApplicationSession: boolean;
  onboarding: boolean;
  activeGameplay: boolean;
  activeGesture: boolean;
  adRemovalActive: boolean;
  consentGranted: boolean;
  lastShownAt: number | null;
  now: number;
};

export function isInterstitialEligible(context: InterstitialContext): boolean {
  return context.completedEligibleGames > 0 &&
    context.completedEligibleGames % monetizationConfig.interstitialEveryEligibleGames === 0 &&
    !context.firstApplicationSession &&
    !context.onboarding &&
    !context.activeGameplay &&
    !context.activeGesture &&
    !context.adRemovalActive &&
    context.consentGranted &&
    (context.lastShownAt === null ||
      context.now - context.lastShownAt >= monetizationConfig.interstitialMinimumIntervalMs);
}
