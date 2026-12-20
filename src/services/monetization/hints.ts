import { monetizationConfig } from './config';

export type HintGrantState = {
  attemptId: string;
  rewardedHintsGranted: number;
  adRemovalActive: boolean;
};

export function canGrantBonusHint(state: HintGrantState): boolean {
  return state.rewardedHintsGranted < monetizationConfig.rewardedHintsPerAttempt;
}

export function applyRewardedHint(
  state: HintGrantState,
  expectedAttemptId: string,
  rewardEarned: boolean,
  rewardEventId: string,
  seenRewardEventIds: ReadonlySet<string>,
): { next: HintGrantState; granted: boolean } {
  if (!rewardEarned || state.attemptId !== expectedAttemptId || !rewardEventId) {
    return { next: state, granted: false };
  }
  if (seenRewardEventIds.has(rewardEventId)) return { next: state, granted: false };
  if (!canGrantBonusHint(state)) return { next: state, granted: false };
  return {
    next: { ...state, rewardedHintsGranted: state.rewardedHintsGranted + 1 },
    granted: true,
  };
}
