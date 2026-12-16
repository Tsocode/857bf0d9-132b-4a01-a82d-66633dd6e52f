import type { Difficulty, Mode } from './types';

export type ResultOutcome = 'victory' | 'failure';

export type ResultSnapshot = {
  resultId: string;
  attemptId: string;
  puzzleId: string;
  seed: number;
  mode: Mode;
  difficulty: Difficulty;
  puzzleDate: string;
  completionTimestamp: number;
  outcome: ResultOutcome;
  finalScore: number;
  previousBestScore: number;
  personalBest: boolean;
  objectivesCompleted: number;
  totalObjectives: number;
  remainingMoves: number;
  successfulSubmissions: number;
  incorrectSubmissions: number;
  totalMoveSubmissions: number;
  accuracy: number | null;
  starRating: number;
  hintsUsed: number;
  dailyStreakIncreased: boolean;
  schemaVersion: 1;
};

export function createPuzzleId(mode: Mode, seed: number, puzzleDate: string) {
  return mode === 'daily' ? `daily:${puzzleDate}:${seed}` : `practice:${seed}`;
}

export function createAttemptId(mode: Mode, seed: number, timestamp: number) {
  return `${mode}:${seed}:${timestamp}`;
}

export function calculateAccuracy(successfulSubmissions: number, totalMoveSubmissions: number): number | null {
  if (totalMoveSubmissions <= 0) return null;
  return Math.round((successfulSubmissions / totalMoveSubmissions) * 100);
}

export function formatResultShareText(result: ResultSnapshot): string {
  const modeName = result.mode === 'daily' ? 'Daily Challenge' : 'Practice';
  const date = result.puzzleDate
    ? new Date(`${result.puzzleDate}T12:00:00`).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : result.difficulty[0].toUpperCase() + result.difficulty.slice(1);
  const stars = '★'.repeat(result.starRating) + '☆'.repeat(3 - result.starRating);
  const accuracy = result.accuracy === null ? '—' : `${result.accuracy}%`;
  return [
    `Sumora — ${modeName}`,
    `${result.difficulty[0].toUpperCase() + result.difficulty.slice(1)}${result.puzzleDate ? ` · ${date}` : ''}`,
    '',
    stars,
    `Score: ${result.finalScore.toLocaleString('en-US')}`,
    `Targets: ${result.objectivesCompleted}/${result.totalObjectives}`,
    `Accuracy: ${accuracy}`,
    '',
    'Can you beat my score?',
  ].join('\n');
}
