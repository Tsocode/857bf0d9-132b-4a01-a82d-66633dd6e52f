import AsyncStorage from '@react-native-async-storage/async-storage';

import { addCalendarDays, localDateString, parseCalendarDate, dailySeedForDate } from '@/src/game/calendar';
import { mergeDailyResult, updateAchievements, type Achievement, type DailyLedger } from '@/src/game/daily';
import type { ResultSnapshot } from '@/src/game/results';
import { gameplayAchievements } from '@/src/game/achievementDefinitions';
import type { Analytics } from '@/src/game/analytics';
import { loadResults, saveResult } from './results';
import { loadStatistics, saveStatistics } from './statistics';
import { captureProgressGeneration, removeProgressItem, writeProgressItem } from './progressWrites';

export const DAILY_LEDGER_KEY = 'sumora.dailyLedger.v1';
export const DAILY_ACHIEVEMENTS_KEY = 'sumora.dailyAchievements.v1';
const PENDING_KEY = 'sumora.dailyPending.v1';
let queue: Promise<void> = Promise.resolve();

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const nullableNumber = (value: unknown) => value === null || (typeof value === 'number' && Number.isFinite(value));

function isLedger(value: unknown): value is DailyLedger {
  return isRecord(value) && Object.entries(value).every(([date, entry]) =>
    !!parseCalendarDate(date) && isRecord(entry) && entry.date === date &&
    typeof entry.puzzleId === 'string' && entry.schemaVersion === 1 &&
    typeof entry.completedOnDate === 'boolean' && nullableNumber(entry.firstCompletedAt) &&
    nullableNumber(entry.bestScore) && nullableNumber(entry.bestStars) && nullableNumber(entry.bestAccuracy),
  );
}

function isAchievements(value: unknown): value is Achievement[] {
  return Array.isArray(value) && value.every((item) => isRecord(item) &&
    typeof item.id === 'string' && typeof item.unlockedAt === 'number' && Number.isFinite(item.unlockedAt));
}

async function readJson<T>(key: string, initial: T, isValid: (value: unknown) => value is T): Promise<T> {
  const raw = await AsyncStorage.getItem(key);
  if (raw === null) return initial;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isValid(parsed)) throw new Error('Invalid data shape');
    return parsed;
  } catch {
    throw new Error(`Saved daily data is corrupt: ${key}`);
  }
}

async function applyResult(result: ResultSnapshot, expectedGeneration: number): Promise<void> {
  const ledger = await readJson(DAILY_LEDGER_KEY, {}, isLedger);
  const next = mergeDailyResult(ledger, result);
  const achievements = await readJson(DAILY_ACHIEVEMENTS_KEY, [], isAchievements);
  await writeProgressItem(DAILY_LEDGER_KEY, JSON.stringify(next), expectedGeneration);
  await writeProgressItem(DAILY_ACHIEVEMENTS_KEY, JSON.stringify(updateAchievements(next, achievements, localDateString(), result.completionTimestamp)), expectedGeneration);
  const stats = await loadStatistics(expectedGeneration);
  const key = `daily:${result.puzzleDate}`;
  const keys = stats.completedPuzzles ?? [];
  const alreadyCompleted = keys.includes(key);
  let dayStreak = stats.dayStreak;
  let lastDailyDate = stats.lastDailyDate;
  if (!alreadyCompleted && result.dailyStreakIncreased) {
    dayStreak = lastDailyDate && addCalendarDays(lastDailyDate, 1) === result.puzzleDate ? dayStreak + 1 : 1;
    lastDailyDate = result.puzzleDate;
  }
  await saveStatistics({
    ...stats, dayStreak, lastDailyDate,
    puzzlesSolved: stats.puzzlesSolved + (alreadyCompleted ? 0 : 1),
    bestScore: Math.max(stats.bestScore, result.finalScore),
    completedPuzzles: alreadyCompleted ? keys : [...keys, key],
  }, expectedGeneration);
  await saveResult(result, expectedGeneration);
}

async function migrateIfNeeded(expectedGeneration: number): Promise<void> {
  const raw = await AsyncStorage.getItem(DAILY_LEDGER_KEY);
  if (raw === null) {
    const [stats, results] = await Promise.all([loadStatistics(expectedGeneration), loadResults()]);
    let ledger: DailyLedger = {};
    for (const key of stats.completedPuzzles ?? []) {
      const date = key.startsWith('daily:') ? key.slice(6) : '';
      if (!parseCalendarDate(date)) continue;
      ledger[date] = {
        date, puzzleId: `daily:${date}:${dailySeedForDate(date)}`, firstCompletedAt: null,
        bestScore: null, bestStars: null, bestAccuracy: null, completedOnDate: false, schemaVersion: 1,
      };
    }
    for (const result of results) ledger = mergeDailyResult(ledger, result);
    await writeProgressItem(DAILY_LEDGER_KEY, JSON.stringify(ledger), expectedGeneration);
  }
}

async function reconcilePending(expectedGeneration: number): Promise<void> {
  const pending = await readJson<ResultSnapshot | null>(PENDING_KEY, null, (value): value is ResultSnapshot | null => {
    if (value === null) return true;
    return isRecord(value) && value.mode === 'daily' && value.outcome === 'victory' &&
      typeof value.puzzleDate === 'string' && !!parseCalendarDate(value.puzzleDate) &&
      typeof value.resultId === 'string' && typeof value.attemptId === 'string' &&
      typeof value.puzzleId === 'string' &&
      (value.difficulty === 'easy' || value.difficulty === 'medium' || value.difficulty === 'hard') &&
      ['seed', 'completionTimestamp', 'finalScore', 'previousBestScore', 'objectivesCompleted',
        'totalObjectives', 'remainingMoves', 'successfulSubmissions', 'incorrectSubmissions',
        'totalMoveSubmissions', 'starRating', 'hintsUsed'].every(
        (key) => typeof value[key] === 'number' && Number.isFinite(value[key]),
      ) && typeof value.personalBest === 'boolean' &&
      nullableNumber(value.accuracy) && typeof value.dailyStreakIncreased === 'boolean' &&
      value.schemaVersion === 1;
  });
  if (!pending) return;
  await applyResult(pending, expectedGeneration);
  await removeProgressItem(PENDING_KEY, expectedGeneration);
}

export async function recordDailyResult(result: ResultSnapshot, expectedGeneration = captureProgressGeneration()): Promise<void> {
  if (result.mode !== 'daily' || result.outcome !== 'victory') return;
  const action = queue.then(async () => {
    await migrateIfNeeded(expectedGeneration);
    await reconcilePending(expectedGeneration);
    await writeProgressItem(PENDING_KEY, JSON.stringify(result), expectedGeneration);
    await applyResult(result, expectedGeneration);
    await removeProgressItem(PENDING_KEY, expectedGeneration);
  });
  queue = action.catch(() => {});
  return action;
}

export async function loadDailyData(expectedGeneration = captureProgressGeneration()): Promise<{ ledger: DailyLedger; achievements: Achievement[] }> {
  const action = queue.then(async () => {
    await migrateIfNeeded(expectedGeneration);
    await reconcilePending(expectedGeneration);
    return {
      ledger: await readJson(DAILY_LEDGER_KEY, {}, isLedger),
      achievements: await readJson(DAILY_ACHIEVEMENTS_KEY, [], isAchievements),
    };
  });
  queue = action.then(() => {}, () => {});
  return action;
}

export async function recordGameplayAchievements(analytics: Analytics, result: ResultSnapshot, expectedGeneration = captureProgressGeneration()): Promise<void> {
  const action = queue.then(async () => {
    const existing = await readJson(DAILY_ACHIEVEMENTS_KEY, [], isAchievements);
    const next = gameplayAchievements(existing, analytics, result);
    if (next.length !== existing.length) await writeProgressItem(DAILY_ACHIEVEMENTS_KEY, JSON.stringify(next), expectedGeneration);
  });
  queue = action.catch(() => {});
  return action;
}
