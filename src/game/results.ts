import type { Difficulty, Mode, PuzzleGameState } from './types';
import type { Statistics } from '@/src/types/statistics';
import { calculateStarRating } from './rating';
import { localDateString } from './calendar';
import { BRAND } from '@/src/theme/config';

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

export function createTerminalResult(state: PuzzleGameState, statistics: Statistics, recoveredAt = Date.now()): ResultSnapshot {
  if (state.status !== 'victory' && state.status !== 'failure') {
    throw new Error('Cannot create a result for a non-terminal puzzle');
  }
  const outcome = state.status;
  const completionTimestamp = state.finishedAt ?? recoveredAt;
  const completedObjectives = state.objectives.filter((objective) => objective.completed).length;
  const totalMoveSubmissions = state.successfulSubmissions + state.incorrectSubmissions;
  const key = `${state.mode}:${state.mode === 'daily' ? state.puzzleDate : state.seed}`;
  const completed = statistics.completedPuzzles ?? [];
  const dailyStreakIncreased = outcome === 'victory' && state.mode === 'daily' &&
    state.puzzleDate === localDateString(new Date(completionTimestamp)) &&
    !completed.includes(key) && statistics.lastDailyDate !== state.puzzleDate;
  return {
    resultId: state.attemptId,
    attemptId: state.attemptId,
    puzzleId: createPuzzleId(state.mode, state.seed, state.puzzleDate),
    seed: state.seed,
    mode: state.mode,
    difficulty: state.difficulty,
    puzzleDate: state.puzzleDate,
    completionTimestamp,
    outcome,
    finalScore: state.score,
    previousBestScore: statistics.bestScore,
    personalBest: outcome === 'victory' && state.score > statistics.bestScore,
    objectivesCompleted: completedObjectives,
    totalObjectives: state.objectives.length,
    remainingMoves: state.movesRemaining,
    successfulSubmissions: state.successfulSubmissions,
    incorrectSubmissions: state.incorrectSubmissions,
    totalMoveSubmissions,
    accuracy: calculateAccuracy(state.successfulSubmissions, totalMoveSubmissions),
    starRating: calculateStarRating(outcome, state.incorrectSubmissions, completedObjectives, state.objectives.length),
    hintsUsed: state.hintsUsed,
    dailyStreakIncreased,
    schemaVersion: 1,
  };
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
    `${BRAND.name} — ${modeName}`,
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
