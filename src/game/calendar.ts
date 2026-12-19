import { hashSeed } from './random';

// Provisional offline availability date; change when the actual release date is known.
export const EARLIEST_DAILY_DATE = '2026-01-01';

export function localDateString(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function parseCalendarDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  if (year < 100 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(year, month - 1, day, 12);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

export function isAvailableDailyDate(value: string, today = localDateString()): boolean {
  return !!parseCalendarDate(value) && !!parseCalendarDate(today) && value >= EARLIEST_DAILY_DATE && value <= today;
}

export function addCalendarDays(value: string, days: number): string {
  const date = parseCalendarDate(value);
  if (!date) throw new Error(`Invalid calendar date: ${value}`);
  date.setDate(date.getDate() + days);
  return localDateString(date);
}

export function dailySeedForDate(value: string): number {
  if (!parseCalendarDate(value)) throw new Error(`Invalid calendar date: ${value}`);
  return hashSeed(`sumora-daily-${value}`);
}

export function selectionAfterDayChange(previousToday: string, today: string, selected: string, month: string) {
  return selected === previousToday && previousToday !== today
    ? { selected: today, month: today.slice(0, 7) }
    : { selected, month };
}

export function calendarMonth(year: number, month: number): (string | null)[] {
  const first = new Date(year, month - 1, 1, 12);
  const days = new Date(year, month, 0, 12).getDate();
  const leading = (first.getDay() + 6) % 7;
  const cells: (string | null)[] = Array.from({ length: leading }, () => null);
  for (let day = 1; day <= days; day += 1) cells.push(localDateString(new Date(year, month - 1, day, 12)));
  while (cells.length % 7) cells.push(null);
  return cells;
}
