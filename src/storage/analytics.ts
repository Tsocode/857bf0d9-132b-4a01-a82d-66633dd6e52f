import AsyncStorage from '@react-native-async-storage/async-storage';
import { addAttempt, puzzleKey, type Analytics } from '@/src/game/analytics';
import { localDateString, parseCalendarDate } from '@/src/game/calendar';
import type { ResultSnapshot } from '@/src/game/results';
import { loadDailyData, recordDailyResult, recordGameplayAchievements } from './dailyLedger';
import { loadResults, saveResult } from './results';
import { loadStatistics, saveStatistics } from './statistics';
import { captureProgressGeneration, removeProgressItem, writeProgressItem } from './progressWrites';
import { clearGameState, loadGameState } from './gameState';
import { clearPracticeSession, loadPracticeSession } from './practiceSession';
import { createTerminalResult } from '@/src/game/results';

export const ANALYTICS_KEY = 'sumora.analytics.v1';
export const TERMINAL_PENDING_KEY = 'sumora.terminalPending.v1';
const NOTIFICATIONS_KEY = 'sumora.achievementNotifications.v1';
let queue: Promise<void> = Promise.resolve();

type NotificationQueue = { schemaVersion: 1; pending: string[]; inFlight: string | null };

async function loadOrMigrate(expectedGeneration: number): Promise<Analytics> {
  const raw = await AsyncStorage.getItem(ANALYTICS_KEY);
  if (raw !== null) {
    let data: Analytics;
    try { data = JSON.parse(raw) as Analytics; } catch { throw new Error('Saved analytics are corrupt'); }
    if (!data || data.schemaVersion !== 1 || !Array.isArray(data.attempts) || !Array.isArray(data.legacyKeys) ||
      !data.legacyKeys.every((key) => typeof key === 'string') ||
      typeof data.trackingSince !== 'string' || !parseCalendarDate(data.trackingSince) || typeof data.partialHistory !== 'boolean' ||
      !Number.isFinite(data.legacyUnknownSolved) || !Number.isFinite(data.legacyBestScore) ||
      !data.attempts.every((item) => item && typeof item.id === 'string' && typeof item.puzzle === 'string' &&
        typeof item.date === 'string' && !!parseCalendarDate(item.date) && ['daily', 'practice'].includes(item.mode) &&
        ['easy', 'medium', 'hard'].includes(item.difficulty) && typeof item.won === 'boolean' &&
        [item.score, item.successful, item.incorrect, item.hints, item.stars].every(Number.isFinite))) {
      throw new Error('Saved analytics are corrupt');
    }
    return data;
  }
  const daily = await loadDailyData(expectedGeneration);
  const [stats, results] = await Promise.all([loadStatistics(expectedGeneration), loadResults()]);
  const keys = new Set([...(stats.completedPuzzles ?? []), ...Object.keys(daily.ledger).map((date) => `daily:${date}`)]);
  const knownWins = new Set(results.filter((item) => item.outcome === 'victory').map(puzzleKey));
  knownWins.forEach((key) => keys.add(key));
  let data: Analytics = {
    schemaVersion: 1, trackingSince: localDateString(),
    partialHistory: stats.puzzlesSolved > 0 || stats.bestScore > 0 || results.length > 0 || keys.size > 0,
    legacyKeys: [...keys], legacyUnknownSolved: Math.max(0, stats.puzzlesSolved - keys.size),
    legacyBestScore: stats.bestScore, attempts: [],
  };
  let observed: Analytics = { ...data, legacyKeys: [], legacyUnknownSolved: 0, attempts: [] };
  for (const result of [...results].sort((a, b) => a.completionTimestamp - b.completionTimestamp)) {
    data = addAttempt(data, result);
    observed = addAttempt(observed, result);
    await recordGameplayAchievements(observed, result, expectedGeneration);
  }
  await writeProgressItem(ANALYTICS_KEY, JSON.stringify(data), expectedGeneration);
  return data;
}

async function applyResult(result: ResultSnapshot, expectedGeneration: number): Promise<void> {
  const current = await loadOrMigrate(expectedGeneration);
  const next = addAttempt(current, result);
  if (next !== current) await writeProgressItem(ANALYTICS_KEY, JSON.stringify(next), expectedGeneration);
  if (result.mode === 'daily' && result.outcome === 'victory') {
    await recordDailyResult(result, expectedGeneration);
  } else {
    if (result.mode === 'practice' && result.outcome === 'victory') {
      const stats = await loadStatistics(expectedGeneration);
      const key = puzzleKey(result);
      const completed = stats.completedPuzzles ?? [];
      await saveStatistics({
        ...stats, puzzlesSolved: stats.puzzlesSolved + (completed.includes(key) ? 0 : 1),
        bestScore: Math.max(stats.bestScore, result.finalScore),
        completedPuzzles: completed.includes(key) ? completed : [...completed, key],
      }, expectedGeneration);
    }
    await saveResult(result, expectedGeneration);
  }
  await recordGameplayAchievements(next, result, expectedGeneration);
}

async function reconcile(expectedGeneration: number): Promise<void> {
  const raw = await AsyncStorage.getItem(TERMINAL_PENDING_KEY);
  if (raw === null) return;
  let saved: { result: ResultSnapshot; knownIds: string[] };
  try { saved = JSON.parse(raw) as typeof saved; } catch { throw new Error('Pending result is corrupt'); }
  if (!saved || !Array.isArray(saved.knownIds) || !saved.knownIds.every((id) => typeof id === 'string')) throw new Error('Pending result is corrupt');
  const result = saved.result;
  if (!result || typeof result.attemptId !== 'string' || typeof result.resultId !== 'string' ||
      typeof result.puzzleId !== 'string' || typeof result.puzzleDate !== 'string' ||
      (result.mode === 'daily' && !parseCalendarDate(result.puzzleDate)) ||
      !['easy', 'medium', 'hard'].includes(result.difficulty) || typeof result.personalBest !== 'boolean' ||
      typeof result.dailyStreakIncreased !== 'boolean' || result.schemaVersion !== 1 ||
      ![result.seed, result.completionTimestamp, result.finalScore, result.previousBestScore, result.objectivesCompleted,
        result.totalObjectives, result.remainingMoves, result.successfulSubmissions, result.incorrectSubmissions,
        result.totalMoveSubmissions, result.starRating, result.hintsUsed].every(Number.isFinite) ||
      !(result.accuracy === null || Number.isFinite(result.accuracy)) || !['daily', 'practice'].includes(result.mode) ||
      !['victory', 'failure'].includes(result.outcome)) throw new Error('Pending result is corrupt');
  await applyResult(result, expectedGeneration);
  const { achievements } = await loadDailyData(expectedGeneration);
  const newlyEarned = achievements.filter((item) => !saved.knownIds.includes(item.id) && item.unlockedAt === result.completionTimestamp).map((item) => item.id);
  if (newlyEarned.length) {
    const pending = await readNotifications();
    const next = [...new Set([...pending.pending, ...newlyEarned])];
    await writeProgressItem(NOTIFICATIONS_KEY, JSON.stringify({ ...pending, pending: next }), expectedGeneration);
  }
  await removeProgressItem(TERMINAL_PENDING_KEY, expectedGeneration);
}

async function readNotifications(): Promise<NotificationQueue> {
  const raw = await AsyncStorage.getItem(NOTIFICATIONS_KEY);
  if (raw === null) return { schemaVersion: 1, pending: [], inFlight: null };
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { throw new Error('Achievement notifications are corrupt'); }
  if (Array.isArray(parsed) && parsed.every((id) => typeof id === 'string')) {
    return { schemaVersion: 1, pending: parsed, inFlight: null };
  }
  if (!parsed || typeof parsed !== 'object') throw new Error('Achievement notifications are corrupt');
  const queue = parsed as Partial<NotificationQueue>;
  if (queue.schemaVersion !== 1 || !Array.isArray(queue.pending) ||
      !queue.pending.every((id) => typeof id === 'string') ||
      !(queue.inFlight === null || (typeof queue.inFlight === 'string' && queue.pending.includes(queue.inFlight)))) {
    throw new Error('Achievement notifications are corrupt');
  }
  return queue as NotificationQueue;
}

export async function recordTerminalResult(result: ResultSnapshot, expectedGeneration = captureProgressGeneration()): Promise<void> {
  const action = queue.then(async () => {
    await reconcile(expectedGeneration);
    const { achievements } = await loadDailyData(expectedGeneration);
    await writeProgressItem(TERMINAL_PENDING_KEY, JSON.stringify({ result, knownIds: achievements.map((item) => item.id) }), expectedGeneration);
    await reconcile(expectedGeneration);
  });
  queue = action.catch(() => {});
  return action;
}

export async function recoverPendingTerminalGames(expectedGeneration = captureProgressGeneration()): Promise<number> {
  const keys = await AsyncStorage.getAllKeys();
  const terminalKeys = keys.filter((key) => /^sumora\.game\.(daily|practice)\.-?\d+$/.test(key));
  let recovered = 0;
  for (const key of terminalKeys) {
    const match = /^sumora\.game\.(daily|practice)\.(-?\d+)$/.exec(key);
    if (!match) continue;
    const mode = match[1] as 'daily' | 'practice';
    const seed = Number(match[2]);
    const state = await loadGameState(mode, seed);
    if (!state || (state.status !== 'victory' && state.status !== 'failure')) continue;
    const statistics = await loadStatistics(expectedGeneration);
    await recordTerminalResult(createTerminalResult(state, statistics), expectedGeneration);
    if (mode === 'practice') {
      const pointer = await loadPracticeSession();
      if (pointer?.seed === seed) await clearPracticeSession(expectedGeneration);
    }
    await clearGameState(mode, seed, expectedGeneration);
    recovered += 1;
  }
  const action = queue.then(() => reconcile(expectedGeneration));
  queue = action.then(() => {}, () => {});
  await action;
  return recovered;
}

export async function claimAchievementNotification(): Promise<string | null> {
  const expectedGeneration = captureProgressGeneration();
  const action = queue.then(async () => {
    await reconcile(expectedGeneration);
    const pending = await readNotifications();
    const id = pending.inFlight ?? pending.pending[0] ?? null;
    if (!id) return null;
    if (pending.inFlight === null) {
      await writeProgressItem(NOTIFICATIONS_KEY, JSON.stringify({ ...pending, inFlight: id }), expectedGeneration);
    }
    return id;
  });
  queue = action.then(() => {}, () => {});
  return action;
}

export async function acknowledgeAchievementNotification(id: string): Promise<void> {
  const expectedGeneration = captureProgressGeneration();
  const action = queue.then(async () => {
    const pending = await readNotifications();
    if (pending.inFlight !== id) return;
    const next: NotificationQueue = {
      ...pending,
      pending: pending.pending.filter((item) => item !== id),
      inFlight: null,
    };
    await writeProgressItem(NOTIFICATIONS_KEY, JSON.stringify(next), expectedGeneration);
  });
  queue = action.then(() => {}, () => {});
  return action;
}

export async function loadAnalyticsData() {
  const expectedGeneration = captureProgressGeneration();
  await recoverPendingTerminalGames(expectedGeneration);
  const action = queue.then(async () => {
    await reconcile(expectedGeneration);
    const analytics = await loadOrMigrate(expectedGeneration);
    const [daily, results] = await Promise.all([loadDailyData(expectedGeneration), loadResults()]);
    return { analytics, ...daily, results };
  });
  queue = action.then(() => {}, () => {});
  return action;
}
