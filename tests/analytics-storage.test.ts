import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import type { ResultSnapshot } from '../src/game/results';
import { metrics } from '../src/game/analytics';

const data = new Map<string, string>();
let failKey = '';
mock.module('@react-native-async-storage/async-storage', { defaultExport: {
  async getItem(key: string) { return data.get(key) ?? null; },
  async getAllKeys() { return [...data.keys()]; },
  async setItem(key: string, value: string) {
    if (key === failKey) { failKey = ''; throw new Error('injected'); }
    data.set(key, value);
  },
  async removeItem(key: string) { data.delete(key); },
} });

function win(id: number): ResultSnapshot {
  return { resultId: `p${id}`, attemptId: `p${id}`, puzzleId: `practice:${id}`, seed: id, mode: 'practice', difficulty: 'easy',
    puzzleDate: '', completionTimestamp: new Date(2026, 11, 16, 12).getTime(), outcome: 'victory', finalScore: 100,
    previousBestScore: 0, personalBest: true, objectivesCompleted: 3, totalObjectives: 3, remainingMoves: 1,
    successfulSubmissions: 3, incorrectSubmissions: 0, totalMoveSubmissions: 3, accuracy: 100, starRating: 3,
    hintsUsed: 0, dailyStreakIncreased: false, schemaVersion: 1 };
}

test('terminal journal recovers each write stage without double counting and retains lifetime data', async () => {
  const { recordTerminalResult, loadAnalyticsData } = await import('../src/storage/analytics');
  for (const [index, key] of ['sumora.analytics.v1', 'sumora.statistics', 'sumora.results.v1', 'sumora.dailyAchievements.v1'].entries()) {
    const result = { ...win(index + 1), finalScore: index === 3 ? 2500 : 100 };
    failKey = key;
    await assert.rejects(recordTerminalResult(result), /injected/);
    await loadAnalyticsData();
    await recordTerminalResult(result);
  }
  for (let index = 5; index <= 60; index += 1) await recordTerminalResult(win(index));
  const loaded = await loadAnalyticsData();
  assert.equal(loaded.analytics.attempts.length, 60);
  assert.equal(loaded.results.length, 50);
  assert.equal(JSON.parse(data.get('sumora.statistics')!).puzzlesSolved, 60);
  assert.equal(loaded.achievements.filter((a) => a.id === 'puzzle-pro').length, 1);
  assert.equal(data.has('sumora.terminalPending.v1'), false);

  const daily: ResultSnapshot = { ...win(100), mode: 'daily', difficulty: 'medium', puzzleDate: '2026-12-16', puzzleId: 'daily:2026-12-16', dailyStreakIncreased: true };
  failKey = 'sumora.dailyLedger.v1';
  await assert.rejects(recordTerminalResult(daily), /injected/);
  const recovered = await loadAnalyticsData();
  assert.equal(recovered.analytics.attempts.filter((a) => a.id === daily.attemptId).length, 1);
  assert.ok(recovered.ledger['2026-12-16']);
  assert.equal(data.has('sumora.terminalPending.v1'), false);

  const hard = { ...win(101), difficulty: 'hard' as const };
  failKey = 'sumora.achievementNotifications.v1';
  await assert.rejects(recordTerminalResult(hard), /injected/);
  await loadAnalyticsData();
  await recordTerminalResult(hard);
  const notifications = JSON.parse(data.get('sumora.achievementNotifications.v1')!) as { pending: string[]; inFlight: string | null };
  assert.equal(notifications.pending.filter((id) => id === 'hard-hitter').length, 1);
});

test('achievement notifications remain claimable until acknowledged', async () => {
  data.clear();
  data.set('sumora.achievementNotifications.v1', JSON.stringify({ schemaVersion: 1, pending: ['hard-hitter'], inFlight: null }));
  const { claimAchievementNotification, acknowledgeAchievementNotification } = await import('../src/storage/analytics');
  const firstClaim = await claimAchievementNotification();
  assert.equal(firstClaim, 'hard-hitter');
  assert.equal(await claimAchievementNotification(), firstClaim);
  assert.equal(JSON.parse(data.get('sumora.achievementNotifications.v1')!).inFlight, firstClaim);
  await acknowledgeAchievementNotification(firstClaim!);
  assert.equal(await claimAchievementNotification(), null);
});

test('startup recovers and clears a saved terminal practice game exactly once', async () => {
  data.clear();
  data.set('sumora.statistics', JSON.stringify({
    dayStreak: 0, puzzlesSolved: 0, bestScore: 0, completedPuzzles: [],
  }));
  const finishedAt = new Date(2026, 11, 16, 12).getTime();
  data.set('sumora.game.practice.777', JSON.stringify({
    mode: 'practice', difficulty: 'easy', seed: 777, puzzleDate: '', board: [],
    objectives: [{ target: 4, completed: true }], objectiveIndex: 1, score: 120,
    movesRemaining: 3, hintsRemaining: 3, status: 'victory', completionStatus: 'completed',
    attemptId: 'practice:777:123', successfulSubmissions: 1, incorrectSubmissions: 0,
    hintsUsed: 0, finishedAt,
  }));
  const { recoverPendingTerminalGames, loadAnalyticsData } = await import('../src/storage/analytics');
  assert.equal(await recoverPendingTerminalGames(), 1);
  assert.equal(data.has('sumora.game.practice.777'), false);
  const loaded = await loadAnalyticsData();
  assert.equal(loaded.analytics.attempts.filter((attempt) => attempt.id === 'practice:777:123').length, 1);
  assert.equal(JSON.parse(data.get('sumora.statistics')!).puzzlesSolved, 1);
  assert.equal(await recoverPendingTerminalGames(), 0);
});

test('migration preserves legacy totals and labels retained attempts as partial', async () => {
  data.clear();
  data.set('sumora.statistics', JSON.stringify({ dayStreak: 1, puzzlesSolved: 3, bestScore: 800, completedPuzzles: ['practice:7', 'daily:2026-12-01'] }));
  data.set('sumora.results.v1', JSON.stringify([win(7)]));
  data.set('sumora.dailyAchievements.v1', JSON.stringify([{ id: 'first-step', unlockedAt: 123 }]));
  const { loadAnalyticsData } = await import('../src/storage/analytics');
  const loaded = await loadAnalyticsData();
  const summary = metrics(loaded.analytics, loaded.ledger, 'all', '2026-12-16');
  assert.equal(summary.solved, 3);
  assert.equal(summary.bestScore, 800);
  assert.equal(summary.attempts.length, 1);
  assert.equal(summary.partial, true);
  assert.equal(loaded.ledger['2026-12-01'].bestScore, null);
  assert.equal(loaded.achievements.find((item) => item.id === 'first-step')?.unlockedAt, 123);
  assert.equal(loaded.achievements.find((item) => item.id === 'sharp-mind')?.unlockedAt, win(7).completionTimestamp);
});
