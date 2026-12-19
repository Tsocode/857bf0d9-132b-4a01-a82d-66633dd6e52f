import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Statistics } from '@/src/types/statistics';
import { captureProgressGeneration, writeProgressItem } from './progressWrites';

const STORAGE_KEY = 'sumora.statistics';
let writeQueue: Promise<void> = Promise.resolve();

export const INITIAL_STATISTICS: Statistics = {
  dayStreak: 0,
  puzzlesSolved: 0,
  bestScore: 0,
  completedPuzzles: [],
};

export async function saveStatistics(statistics: Statistics, expectedGeneration = captureProgressGeneration()): Promise<void> {
  const action = writeQueue.then(() => writeProgressItem(STORAGE_KEY, JSON.stringify(statistics), expectedGeneration));
  writeQueue = action.catch(() => {});
  await action;
}

export async function loadStatistics(expectedGeneration = captureProgressGeneration()): Promise<Statistics> {
  const stored = await AsyncStorage.getItem(STORAGE_KEY);
  if (!stored) {
    await writeProgressItem(STORAGE_KEY, JSON.stringify(INITIAL_STATISTICS), expectedGeneration);
    return INITIAL_STATISTICS;
  }

  try {
    const parsed = JSON.parse(stored) as Partial<Statistics>;
    return {
      dayStreak: typeof parsed.dayStreak === 'number' ? parsed.dayStreak : 0,
      puzzlesSolved: typeof parsed.puzzlesSolved === 'number' ? parsed.puzzlesSolved : 0,
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      completedPuzzles: Array.isArray(parsed.completedPuzzles) ? parsed.completedPuzzles : [],
      lastDailyDate: typeof parsed.lastDailyDate === 'string' ? parsed.lastDailyDate : undefined,
    };
  } catch {
    throw new Error('Saved statistics are corrupt');
  }
}
