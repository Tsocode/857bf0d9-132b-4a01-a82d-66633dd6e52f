import { addCalendarDays, EARLIEST_DAILY_DATE, parseCalendarDate } from './calendar';
import type { ResultSnapshot } from './results';

export type DailyEntry = {
  date: string;
  puzzleId: string;
  firstCompletedAt: number | null;
  bestScore: number | null;
  bestStars: number | null;
  bestAccuracy: number | null;
  completedOnDate: boolean;
  schemaVersion: 1;
};
export type DailyLedger = Record<string, DailyEntry>;
export type Achievement = { id: string; unlockedAt: number };

export function mergeDailyResult(ledger: DailyLedger, result: ResultSnapshot): DailyLedger {
  if (result.mode !== 'daily' || result.outcome !== 'victory' || !parseCalendarDate(result.puzzleDate)) return ledger;
  const previous = ledger[result.puzzleDate];
  const completed = new Date(result.completionTimestamp);
  const completedOnDate = !Number.isNaN(completed.getTime()) &&
    `${completed.getFullYear()}-${String(completed.getMonth() + 1).padStart(2, '0')}-${String(completed.getDate()).padStart(2, '0')}` === result.puzzleDate;
  const maxNullable = (a: number | null, b: number | null) => a === null ? b : b === null ? a : Math.max(a, b);
  return {
    ...ledger,
    [result.puzzleDate]: {
      date: result.puzzleDate,
      puzzleId: result.puzzleId,
      firstCompletedAt: previous?.firstCompletedAt ?? result.completionTimestamp,
      bestScore: maxNullable(previous?.bestScore ?? null, result.finalScore),
      bestStars: maxNullable(previous?.bestStars ?? null, result.starRating),
      bestAccuracy: maxNullable(previous?.bestAccuracy ?? null, result.accuracy),
      completedOnDate: (previous?.completedOnDate ?? false) || completedOnDate,
      schemaVersion: 1,
    },
  };
}

export function streaks(ledger: DailyLedger, today: string): { current: number; longest: number } {
  const dates = Object.values(ledger).filter((entry) => entry.completedOnDate && entry.date <= today).map((entry) => entry.date).sort();
  let longest = 0;
  let run = 0;
  let previous = '';
  for (const date of dates) {
    run = previous && addCalendarDays(previous, 1) === date ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = date;
  }
  return { current: previous === today || previous === addCalendarDays(today, -1) ? run : 0, longest };
}

export function monthlyProgress(ledger: DailyLedger, year: number, month: number, today: string) {
  const count = new Date(year, month, 0, 12).getDate();
  let available = 0;
  let completed = 0;
  let elapsedCompleted = 0;
  for (let day = 1; day <= count; day += 1) {
    const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    if (date < EARLIEST_DAILY_DATE) continue;
    available += 1;
    if (ledger[date]) {
      completed += 1;
      if (date <= today) elapsedCompleted += 1;
    }
  }
  return { available, completed, elapsedCompleted };
}

export function updateAchievements(ledger: DailyLedger, existing: Achievement[], today: string, timestamp: number): Achievement[] {
  const unlocked = new Set(existing.map((achievement) => achievement.id));
  const next = [...existing];
  const add = (id: string) => { if (!unlocked.has(id)) { next.push({ id, unlockedAt: timestamp }); unlocked.add(id); } };
  if (Object.keys(ledger).length) add('first-step');
  const longest = streaks(ledger, today).longest;
  for (const [threshold, id] of [[3, 'momentum'], [7, 'on-a-roll'], [14, 'unstoppable'], [30, 'daily-master']] as const) {
    if (longest >= threshold) add(id);
  }
  const months = new Set(Object.keys(ledger).map((date) => date.slice(0, 7)));
  for (const month of months) {
    const [year, monthNumber] = month.split('-').map(Number);
    const days = new Date(year, monthNumber, 0, 12).getDate();
    if (`${month}-01` < EARLIEST_DAILY_DATE) continue;
    if (Array.from({ length: days }, (_, index) => ledger[`${month}-${String(index + 1).padStart(2, '0')}`]?.completedOnDate).every(Boolean)) add('perfect-month');
  }
  return next;
}
