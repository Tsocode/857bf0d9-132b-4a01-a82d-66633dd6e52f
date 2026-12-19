import { addCalendarDays, localDateString } from './calendar';
import type { DailyLedger } from './daily';
import type { ResultSnapshot } from './results';
import type { Difficulty, Mode } from './types';

export type Period = 'all' | '30' | '7';
export type AnalyticsAttempt = {
  id: string;
  puzzle: string;
  date: string;
  mode: Mode;
  difficulty: Difficulty;
  won: boolean;
  score: number;
  successful: number;
  incorrect: number;
  hints: number;
  stars: number;
};
export type Analytics = {
  schemaVersion: 1;
  trackingSince: string;
  partialHistory: boolean;
  legacyKeys: string[];
  legacyUnknownSolved: number;
  legacyBestScore: number;
  attempts: AnalyticsAttempt[];
};

export function puzzleKey(result: ResultSnapshot): string {
  return result.mode === 'daily' ? `daily:${result.puzzleDate}` : `practice:${result.seed}`;
}

export function addAttempt(analytics: Analytics, result: ResultSnapshot): Analytics {
  if (analytics.attempts.some((attempt) => attempt.id === result.attemptId)) return analytics;
  return {
    ...analytics,
    attempts: [...analytics.attempts, {
      id: result.attemptId, puzzle: puzzleKey(result),
      date: localDateString(new Date(result.completionTimestamp)),
      mode: result.mode, difficulty: result.difficulty, won: result.outcome === 'victory',
      score: result.finalScore, successful: result.successfulSubmissions,
      incorrect: result.incorrectSubmissions, hints: result.hintsUsed, stars: result.starRating,
    }],
  };
}

export function periodStart(period: Period, today: string): string | null {
  return period === 'all' ? null : addCalendarDays(today, period === '7' ? -6 : -29);
}

export function metrics(analytics: Analytics, ledger: DailyLedger, period: Period, today: string) {
  const start = periodStart(period, today);
  const attempts = analytics.attempts.filter((a) => a.date <= today && (!start || a.date >= start));
  const wins = attempts.filter((a) => a.won);
  const keys = new Set(wins.map((a) => a.puzzle));
  if (period === 'all') analytics.legacyKeys.forEach((key) => keys.add(key));
  const solved = keys.size + (period === 'all' ? analytics.legacyUnknownSolved : 0);
  const successful = attempts.reduce((sum, a) => sum + a.successful, 0);
  const total = attempts.reduce((sum, a) => sum + a.successful + a.incorrect, 0);
  const dates = Object.values(ledger).filter((entry) => entry.completedOnDate && entry.date <= today && (!start || entry.date >= start)).map((entry) => entry.date).sort();
  let bestStreak = 0;
  let run = 0;
  let previous = '';
  for (const date of dates) {
    run = previous && addCalendarDays(previous, 1) === date ? run + 1 : 1;
    bestStreak = Math.max(bestStreak, run);
    previous = date;
  }
  return {
    attempts, wins: wins.length, losses: attempts.length - wins.length, solved,
    bestScore: Math.max(period === 'all' ? analytics.legacyBestScore : 0, ...wins.map((a) => a.score)),
    winRate: attempts.length ? Math.round(wins.length * 100 / attempts.length) : null,
    accuracy: total ? Math.round(successful * 100 / total) : null,
    bestStreak, partial: analytics.partialHistory && (!start || start <= analytics.trackingSince),
  };
}

export function currentWeek(today: string): string[] {
  const day = new Date(`${today}T12:00:00`).getDay();
  const monday = addCalendarDays(today, -((day + 6) % 7));
  return Array.from({ length: 7 }, (_, index) => addCalendarDays(monday, index));
}

export type PerformanceBucket = { start: string; end: string; solved: number; accuracy: number | null };
export function performanceBuckets(attempts: AnalyticsAttempt[], start: string, end: string, maxBuckets = 7): PerformanceBucket[] {
  const ordinal = (date: string) => {
    const [year, month, day] = date.split('-').map(Number);
    return Date.UTC(year, month - 1, day) / 86400000;
  };
  const length = Math.max(1, ordinal(end) - ordinal(start) + 1);
  const width = Math.ceil(length / maxBuckets);
  const buckets: PerformanceBucket[] = [];
  for (let offset = 0; offset < length; offset += width) {
    const from = addCalendarDays(start, offset);
    const to = addCalendarDays(start, Math.min(length - 1, offset + width - 1));
    const rows = attempts.filter((a) => a.date >= from && a.date <= to);
    const successful = rows.reduce((sum, a) => sum + a.successful, 0);
    const total = rows.reduce((sum, a) => sum + a.successful + a.incorrect, 0);
    buckets.push({
      start: from, end: to, solved: new Set(rows.filter((a) => a.won).map((a) => a.puzzle)).size,
      accuracy: total ? Math.round(successful * 100 / total) : null,
    });
  }
  return buckets;
}
