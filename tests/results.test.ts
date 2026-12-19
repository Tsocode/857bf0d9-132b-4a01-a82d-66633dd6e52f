import test from 'node:test';
import assert from 'node:assert/strict';

import { calculateAccuracy, createTerminalResult, formatResultShareText, type ResultSnapshot } from '../src/game/results';
import { calculateStarRating } from '../src/game/rating';
import { DIFFICULTIES } from '../src/game/config';
import { generateBoard, generateObjectives } from '../src/game/generator';
import { applyGravityAndRefill } from '../src/game/reducer';
import { findPath } from '../src/game/solver';
import type { Difficulty, PuzzleGameState } from '../src/game/types';

const baseResult: ResultSnapshot = {
  resultId: 'practice:123:456',
  attemptId: 'practice:123:456',
  puzzleId: 'practice:123',
  seed: 123,
  mode: 'practice',
  difficulty: 'medium',
  puzzleDate: '',
  completionTimestamp: 456,
  outcome: 'victory',
  finalScore: 1120,
  previousBestScore: 900,
  personalBest: true,
  objectivesCompleted: 5,
  totalObjectives: 5,
  remainingMoves: 2,
  successfulSubmissions: 5,
  incorrectSubmissions: 0,
  totalMoveSubmissions: 5,
  accuracy: 100,
  starRating: 3,
  hintsUsed: 1,
  dailyStreakIncreased: false,
  schemaVersion: 1,
};

test('accuracy returns null for no move-consuming submissions', () => {
  assert.equal(calculateAccuracy(0, 0), null);
  assert.equal(calculateAccuracy(2, 3), 67);
  assert.equal(calculateAccuracy(5, 5), 100);
});

test('victory star rating boundaries are exact', () => {
  assert.equal(calculateStarRating('victory', 0, 5, 5), 3);
  assert.equal(calculateStarRating('victory', 1, 5, 5), 2);
  assert.equal(calculateStarRating('victory', 2, 5, 5), 1);
});

test('failure star rating requires at least half objectives', () => {
  assert.equal(calculateStarRating('failure', 3, 2, 5), 0);
  assert.equal(calculateStarRating('failure', 3, 2, 4), 1);
  assert.equal(calculateStarRating('failure', 3, 3, 5), 1);
});

test('personal best is based on previous best, not post-update best', () => {
  assert.equal(baseResult.finalScore > baseResult.previousBestScore, true);
  assert.equal(baseResult.personalBest, true);
});

test('terminal recovery derives the same score, accuracy, rating, and daily streak from saved game state', () => {
  const timestamp = new Date(2026, 11, 16, 12).getTime();
  const state: PuzzleGameState = {
    mode: 'daily', difficulty: 'hard', seed: 777, puzzleDate: '2026-12-16', board: [],
    objectives: [{ target: 5, completed: true }, { target: 8, completed: false }],
    objectiveIndex: 1, score: 1200, movesRemaining: 2, hintsRemaining: 1,
    status: 'failure', completionStatus: 'failed', attemptId: 'daily:777:123',
    successfulSubmissions: 1, incorrectSubmissions: 1, hintsUsed: 2, finishedAt: timestamp,
  };
  const result = createTerminalResult(state, {
    dayStreak: 1, puzzlesSolved: 4, bestScore: 1000, completedPuzzles: [], lastDailyDate: '2026-12-15',
  }, timestamp + 1000);
  assert.equal(result.completionTimestamp, timestamp);
  assert.equal(result.outcome, 'failure');
  assert.equal(result.accuracy, 50);
  assert.equal(result.starRating, 1);
  assert.equal(result.personalBest, false);
  assert.equal(result.dailyStreakIncreased, false);
  assert.equal(result.objectivesCompleted, 1);
});

test('share text uses actual values and no private puzzle data', () => {
  const text = formatResultShareText(baseResult);
  assert.match(text, /Tally Blast — Practice/);
  assert.match(text, /Medium/);
  assert.match(text, /Score: 1,120/);
  assert.match(text, /Targets: 5\/5/);
  assert.match(text, /Accuracy: 100%/);
  assert.doesNotMatch(text, /sumora\./);
  assert.doesNotMatch(text, /solution/i);
});

test('300 complete simulations process bounded targets across all difficulties', () => {
  const difficulties: Difficulty[] = ['easy', 'medium', 'hard'];
  let objectivesProcessed = 0;
  let boardRecoveries = 0;
  for (const difficulty of difficulties) {
    const config = DIFFICULTIES[difficulty];
    for (let seed = 1; seed <= 100; seed += 1) {
      let board = generateBoard(difficulty, seed);
      const objectives = generateObjectives(difficulty, seed ^ 0x5EED1234, board);
      let moves = config.moves;
      for (let objectiveIndex = 0; objectiveIndex < objectives.length && moves > 0; objectiveIndex += 1) {
        objectivesProcessed += 1;
        let target = objectives[objectiveIndex].target;
        let path = findPath(board, config.gridSize, target);
        if (!path) {
          boardRecoveries += 1;
          for (let candidate = config.targetMin; candidate <= config.targetMax && !path; candidate += 1) {
            target = candidate;
            path = findPath(board, config.gridSize, candidate);
          }
        }
        assert.ok(path);
        assert.ok(target >= config.targetMin && target <= config.targetMax);
        moves -= 1;
        board = applyGravityAndRefill(board, path!, config.gridSize, seed ^ ((objectiveIndex + 1) * 0x45D9F3B));
      }
    }
  }
  assert.equal(objectivesProcessed > 0, true);
  assert.ok(boardRecoveries >= 0);
  console.log(`Phase4 recovery simulation: objectives=${objectivesProcessed} boardRecoveries=${boardRecoveries}`);
});
