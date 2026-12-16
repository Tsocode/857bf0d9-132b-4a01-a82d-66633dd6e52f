import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import type { ResultSnapshot } from '../src/game/results';

const values = new Map<string, string>();
let failKey: string | null = null;
const storage = {
  async getItem(key: string) { return values.get(key) ?? null; },
  async setItem(key: string, value: string) {
    if (failKey === key) { failKey = null; throw new Error('injected write failure'); }
    values.set(key, value);
  },
  async removeItem(key: string) { values.delete(key); },
};

mock.module('@react-native-async-storage/async-storage', { defaultExport: storage });

function result(date: string, suffix = ''): ResultSnapshot {
  return {
    resultId: `r:${date}${suffix}`, attemptId: `r:${date}${suffix}`,
    puzzleId: `daily:${date}`, seed: 1, mode: 'daily', difficulty: 'medium',
    puzzleDate: date, completionTimestamp: new Date(`${date}T12:00:00`).getTime(),
    outcome: 'victory', finalScore: 100, previousBestScore: 0, personalBest: true,
    objectivesCompleted: 5, totalObjectives: 5, remainingMoves: 2,
    successfulSubmissions: 5, incorrectSubmissions: 0, totalMoveSubmissions: 5,
    accuracy: 100, starRating: 3, hintsUsed: 0, dailyStreakIncreased: true, schemaVersion: 1,
  };
}

test('daily storage migrates, recovers interrupted writes, and retains more than 50 days', async () => {
  const { loadDailyData, recordDailyResult } = await import('../src/storage/dailyLedger');
  values.set('sumora.statistics', JSON.stringify({
    dayStreak: 1, puzzlesSolved: 1, bestScore: 0, completedPuzzles: ['daily:2026-01-01'],
  }));
  let data = await loadDailyData();
  assert.equal(data.ledger['2026-01-01'].bestScore, null);
  assert.equal(data.ledger['2026-01-01'].completedOnDate, false);

  failKey = 'sumora.statistics';
  await assert.rejects(recordDailyResult(result('2026-01-02')), /injected/);
  assert.ok(values.has('sumora.dailyPending.v1'));
  data = await loadDailyData();
  assert.ok(data.ledger['2026-01-02']);
  assert.equal(values.has('sumora.dailyPending.v1'), false);

  await recordDailyResult(result('2026-01-02', ':replay'));
  const statistics = JSON.parse(values.get('sumora.statistics')!);
  assert.equal(statistics.puzzlesSolved, 2);
  assert.equal(statistics.completedPuzzles.filter((key: string) => key === 'daily:2026-01-02').length, 1);

  failKey = 'sumora.statistics';
  await assert.rejects(recordDailyResult(result('2026-01-03')), /injected/);
  await recordDailyResult(result('2026-01-04'));
  data = await loadDailyData();
  assert.ok(data.ledger['2026-01-03']);
  assert.ok(data.ledger['2026-01-04']);
  assert.equal(values.has('sumora.dailyPending.v1'), false);

  for (let day = 5; day <= 62; day += 1) {
    const date = new Date(2026, 0, day, 12);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    await recordDailyResult(result(key));
  }
  data = await loadDailyData();
  assert.equal(Object.keys(data.ledger).length, 62);
  assert.equal(JSON.parse(values.get('sumora.results.v1')!).length, 50);

  values.set('sumora.dailyLedger.v1', '{');
  await assert.rejects(loadDailyData(), /corrupt/);
  assert.equal(values.get('sumora.dailyLedger.v1'), '{');
  values.set('sumora.dailyLedger.v1', '[]');
  await assert.rejects(loadDailyData(), /corrupt/);
  assert.equal(values.get('sumora.dailyLedger.v1'), '[]');
});
