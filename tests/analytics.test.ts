import test from 'node:test';
import assert from 'node:assert/strict';
import { addAttempt, currentWeek, metrics, performanceBuckets, type Analytics } from '../src/game/analytics';
import { ACHIEVEMENT_DEFINITIONS, gameplayAchievements } from '../src/game/achievementDefinitions';
import type { ResultSnapshot } from '../src/game/results';
import type { PuzzleGameState } from '../src/game/types';
import { generateBoard, generateObjectives } from '../src/game/generator';
import { applyGravityAndRefill, ensureNextObjectiveSolvable } from '../src/game/reducer';
import { findPath } from '../src/game/solver';
import { mulberry32 } from '../src/game/random';
import { basePathScore, victoryBonus } from '../src/game/scoring';

const empty: Analytics = { schemaVersion: 1, trackingSince: '2026-01-01', partialHistory: false, legacyKeys: [], legacyUnknownSolved: 0, legacyBestScore: 0, attempts: [] };
function result(id: string, outcome: 'victory' | 'failure', date: string, seed = 1): ResultSnapshot {
  return { resultId: id, attemptId: id, puzzleId: `practice:${seed}`, seed, mode: 'practice', difficulty: 'hard',
    puzzleDate: '', completionTimestamp: new Date(`${date}T12:00:00`).getTime(), outcome, finalScore: 2500,
    previousBestScore: 0, personalBest: true, objectivesCompleted: 8, totalObjectives: 8, remainingMoves: 1,
    successfulSubmissions: 8, incorrectSubmissions: 2, totalMoveSubmissions: 10, accuracy: 80, starRating: 1,
    hintsUsed: 0, dailyStreakIncreased: false, schemaVersion: 1 };
}

test('attempts are idempotent and replay wins count as distinct attempts but one puzzle', () => {
  const first = result('a', 'victory', '2026-12-10');
  let data = addAttempt(empty, first);
  assert.equal(addAttempt(data, first), data);
  data = addAttempt(data, result('b', 'victory', '2026-12-11'));
  data = addAttempt(data, result('c', 'failure', '2026-12-16', 2));
  const all = metrics(data, {}, 'all', '2026-12-16');
  assert.deepEqual([all.solved, all.wins, all.losses, all.winRate, all.accuracy], [1, 2, 1, 67, 80]);
  assert.equal(metrics(data, {}, '7', '2026-12-16').attempts.length, 3);
  assert.equal(metrics(data, {}, '7', '2026-12-15').attempts.length, 2);
  assert.equal(metrics(empty, {}, 'all', '2026-12-16').winRate, null);
  assert.equal(metrics(empty, {}, 'all', '2026-12-16').accuracy, null);
  assert.deepEqual(currentWeek('2027-01-01'), ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
});

test('achievement definitions are stable and gameplay thresholds exclude failures', () => {
  assert.equal(new Set(ACHIEVEMENT_DEFINITIONS.map((entry) => entry.id)).size, 12);
  const win = result('a', 'victory', '2026-12-16');
  const earned = gameplayAchievements([], addAttempt(empty, win), win);
  assert.deepEqual(earned.map((a) => a.id), ['high-roller', 'hard-hitter', 'independent']);
  assert.equal(gameplayAchievements(earned, empty, { ...win, outcome: 'failure' }), earned);
  assert.deepEqual(gameplayAchievements(earned, empty, win), earned);
  let many = empty;
  for (let index = 1; index <= 100; index += 1) {
    const item = result(`unique-${index}`, 'victory', '2026-12-16', index);
    many = addAttempt(many, item);
    const ids = gameplayAchievements([], many, item).map((achievement) => achievement.id);
    if (index === 24) assert.equal(ids.includes('puzzle-pro'), false);
    if (index === 25) assert.equal(ids.includes('puzzle-pro'), true);
    if (index === 99) assert.equal(ids.includes('century-club'), false);
    if (index === 100) assert.equal(ids.includes('century-club'), true);
  }
  assert.equal(gameplayAchievements([], empty, { ...win, finalScore: 2499 }).some((item) => item.id === 'high-roller'), false);
  assert.equal(gameplayAchievements([], empty, { ...win, incorrectSubmissions: 0 }).some((item) => item.id === 'sharp-mind'), true);
  assert.equal(gameplayAchievements([], empty, { ...win, hintsUsed: 1 }).some((item) => item.id === 'independent'), false);
});

test('ranges, weighted buckets and streaks respect local dates', () => {
  let data = addAttempt(empty, result('old', 'victory', '2026-11-16', 9));
  data = addAttempt(data, result('in', 'victory', '2026-11-17', 10));
  data = addAttempt(data, { ...result('recent', 'failure', '2026-12-16', 11), successfulSubmissions: 1, incorrectSubmissions: 9 });
  const ledger = Object.fromEntries(['2026-12-13', '2026-12-14', '2026-12-15'].map((date) => [date, {
    date, puzzleId: date, firstCompletedAt: null, bestScore: null, bestStars: null, bestAccuracy: null, completedOnDate: true, schemaVersion: 1 as const,
  }]));
  const last30 = metrics(data, ledger, '30', '2026-12-16');
  assert.equal(last30.attempts.length, 2);
  assert.equal(last30.accuracy, 45);
  assert.equal(last30.bestScore, 2500);
  assert.equal(last30.bestStreak, 3);
  const last7 = metrics(data, ledger, '7', '2026-12-16');
  assert.equal(last7.attempts.length, 1);
  assert.equal(last7.bestScore, 0);
  assert.deepEqual([last7.wins, last7.losses, last7.winRate], [0, 1, 0]);
  const buckets = performanceBuckets(last30.attempts, '2026-11-17', '2026-12-16');
  assert.equal(buckets[0].start, '2026-11-17');
  assert.equal(buckets[buckets.length - 1].end, '2026-12-16');
  assert.equal(buckets.reduce((sum, bucket) => sum + bucket.solved, 0), 1);
  assert.ok(buckets.some((bucket) => bucket.accuracy === null));
});

test('high roller threshold is attainable with a production hard puzzle', () => {
  const seed = 1200;
  const board = generateBoard('hard', seed);
  let state: PuzzleGameState = { mode: 'practice', difficulty: 'hard', seed, puzzleDate: '', board,
    objectives: generateObjectives('hard', seed ^ 0x5EED1234, board), objectiveIndex: 0, score: 0,
    movesRemaining: 10, hintsRemaining: 3, status: 'playing', completionStatus: 'unfinished',
    attemptId: 'test', successfulSubmissions: 0, incorrectSubmissions: 0, hintsUsed: 0 };
  for (let index = 0; index < 8; index += 1) {
    const target = state.objectives[index].target;
    const path = findPath(state.board, 6, target);
    assert.ok(path);
    const rng = mulberry32(state.seed ^ (state.movesRemaining * 0x45D9F3B));
    state = ensureNextObjectiveSolvable({
      ...state, score: state.score + basePathScore(target, path.length),
      board: applyGravityAndRefill(state.board, path, 6, Math.floor(rng() * 0xffffffff) >>> 0),
      objectives: state.objectives.map((objective, position) => position === index ? { ...objective, completed: true } : objective),
      movesRemaining: state.movesRemaining - 1, objectiveIndex: index + 1,
    });
  }
  assert.ok(state.score + victoryBonus(state.movesRemaining) >= 2500);
});
