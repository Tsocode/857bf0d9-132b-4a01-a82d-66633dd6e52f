export function basePathScore(target: number, pathLength: number): number {
  return target * 10 + Math.max(0, pathLength - 2) * 10;
}

export function victoryBonus(movesRemaining: number): number {
  return Math.max(0, movesRemaining) * 100;
}

export type SubmissionResult = 'ignored' | 'incorrect' | 'correct';

export function evaluateSubmission(pathLength: number, runningSum: number, target: number): SubmissionResult {
  if (pathLength < 2) return 'ignored';
  return runningSum === target ? 'correct' : 'incorrect';
}
