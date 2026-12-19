import test from 'node:test';
import assert from 'node:assert/strict';
import { addCalendarDays, calendarMonth, dailySeedForDate, EARLIEST_DAILY_DATE, isAvailableDailyDate, parseCalendarDate, selectionAfterDayChange } from '../src/game/calendar';
import { mergeDailyResult, monthlyProgress, streaks, updateAchievements, type DailyLedger } from '../src/game/daily';
import { hashSeed } from '../src/game/random';
import type { ResultSnapshot } from '../src/game/results';

function result(date: string, completed: string, overrides: Partial<ResultSnapshot> = {}): ResultSnapshot {
  return {
    resultId: `r:${date}`, attemptId: `r:${date}`, puzzleId: `daily:${date}`, seed: 1, mode: 'daily',
    difficulty: 'medium', puzzleDate: date, completionTimestamp: new Date(`${completed}T12:00:00`).getTime(),
    outcome: 'victory', finalScore: 100, previousBestScore: 0, personalBest: true,
    objectivesCompleted: 5, totalObjectives: 5, remainingMoves: 2, successfulSubmissions: 5,
    incorrectSubmissions: 0, totalMoveSubmissions: 5, accuracy: 100, starRating: 3,
    hintsUsed: 0, dailyStreakIncreased: true, schemaVersion: 1, ...overrides,
  };
}

test('calendar is Monday-first and renders four, five and six weeks', () => {
  assert.equal(calendarMonth(2027, 2).length, 28);
  assert.equal(calendarMonth(2026, 12).length, 35);
  assert.equal(calendarMonth(2026, 3).length, 42);
  assert.equal(calendarMonth(2026, 12)[0], null);
  assert.equal(calendarMonth(2026, 12)[1], '2026-12-01');
});

test('strict date validation, leap year, bounds, year and DST boundaries', () => {
  assert.equal(parseCalendarDate('2026-02-30'), null);
  assert.ok(parseCalendarDate('2028-02-29'));
  assert.equal(parseCalendarDate('2027-02-29'), null);
  assert.equal(isAvailableDailyDate('2026-01-01', '2026-01-01'), true);
  assert.equal(isAvailableDailyDate('2025-12-31', '2026-01-01'), false);
  assert.equal(isAvailableDailyDate('2026-01-02', '2026-01-01'), false);
  assert.equal(EARLIEST_DAILY_DATE, '2026-01-01');
  assert.equal(addCalendarDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addCalendarDays('2026-03-08', 1), '2026-03-09');
  assert.equal(dailySeedForDate('2026-12-16'), hashSeed('sumora-daily-2026-12-16'));
});

test('midnight follows today without changing an intentional historical selection', () => {
  assert.deepEqual(selectionAfterDayChange('2026-12-31', '2027-01-01', '2026-12-31', '2026-12'), { selected: '2027-01-01', month: '2027-01' });
  assert.deepEqual(selectionAfterDayChange('2026-12-31', '2027-01-01', '2026-12-20', '2026-12'), { selected: '2026-12-20', month: '2026-12' });
});

test('replays improve records without duplicate credit; practice and failures do not count', () => {
  let ledger = mergeDailyResult({}, result('2026-12-10', '2026-12-10'));
  ledger = mergeDailyResult(ledger, result('2026-12-10', '2026-12-11', { finalScore: 200, starRating: 2 }));
  assert.equal(Object.keys(ledger).length, 1);
  assert.equal(ledger['2026-12-10'].bestScore, 200);
  assert.equal(ledger['2026-12-10'].bestStars, 3);
  assert.equal(ledger['2026-12-10'].completedOnDate, true);
  assert.equal(mergeDailyResult(ledger, result('2026-12-11', '2026-12-11', { mode: 'practice' })), ledger);
  assert.equal(mergeDailyResult(ledger, result('2026-12-11', '2026-12-11', { outcome: 'failure' })), ledger);
});

test('streaks preserve yesterday, reset after a missed day, and ignore backfills', () => {
  let ledger: DailyLedger = {};
  for (const date of ['2026-12-08', '2026-12-09', '2026-12-10']) ledger = mergeDailyResult(ledger, result(date, date));
  ledger = mergeDailyResult(ledger, result('2026-12-11', '2026-12-12'));
  assert.deepEqual(streaks(ledger, '2026-12-11'), { current: 3, longest: 3 });
  assert.deepEqual(streaks(ledger, '2026-12-12'), { current: 0, longest: 3 });
  ledger = mergeDailyResult(ledger, result('2026-12-12', '2026-12-12'));
  assert.deepEqual(streaks(ledger, '2026-12-12'), { current: 1, longest: 3 });
});

test('monthly progress and achievement unlocks use actual daily data', () => {
  let ledger: DailyLedger = {};
  for (let day = 1; day <= 31; day += 1) {
    const date = `2026-01-${String(day).padStart(2, '0')}`;
    ledger = mergeDailyResult(ledger, result(date, date));
  }
  assert.deepEqual(monthlyProgress(ledger, 2026, 1, '2026-01-31'), { available: 31, completed: 31, elapsedCompleted: 31 });
  const earned = updateAchievements(ledger, [], '2026-01-31', 123);
  assert.deepEqual(earned.map((entry) => entry.id), ['first-step', 'momentum', 'on-a-roll', 'unstoppable', 'daily-master', 'perfect-month']);
  assert.deepEqual(updateAchievements(ledger, earned, '2026-01-31', 456), earned);
  assert.equal(monthlyProgress(ledger, 2025, 12, '2026-01-31').available, 0);
});
