export type RatingThresholds = {
  victory: { threeMaxIncorrect: number; twoMaxIncorrect: number };
  failure: { halfCompletedMinimum: number };
};

export const STAR_THRESHOLDS: RatingThresholds = {
  victory: { threeMaxIncorrect: 0, twoMaxIncorrect: 1 },
  failure: { halfCompletedMinimum: 0.5 },
};

export function calculateStarRating(
  outcome: 'victory' | 'failure',
  incorrectSubmissions: number,
  objectivesCompleted: number,
  totalObjectives: number,
  thresholds: RatingThresholds = STAR_THRESHOLDS,
): number {
  if (outcome === 'victory') {
    if (incorrectSubmissions <= thresholds.victory.threeMaxIncorrect) return 3;
    if (incorrectSubmissions <= thresholds.victory.twoMaxIncorrect) return 2;
    return 1;
  }
  return objectivesCompleted / Math.max(1, totalObjectives) >= thresholds.failure.halfCompletedMinimum ? 1 : 0;
}
