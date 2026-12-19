import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ResultSnapshot } from '@/src/game/results';
import { captureProgressGeneration, writeProgressItem } from './progressWrites';

export const RESULTS_KEY = 'sumora.results.v1';
export const RESULT_HISTORY_LIMIT = 50;
let resultWriteQueue: Promise<void> = Promise.resolve();

export async function loadResults(): Promise<ResultSnapshot[]> {
  const stored = await AsyncStorage.getItem(RESULTS_KEY);
  if (!stored) return [];
  try {
    const parsed = JSON.parse(stored) as unknown;
    if (!Array.isArray(parsed) || !parsed.every((item) =>
      typeof item === 'object' && item !== null &&
      (item as Partial<ResultSnapshot>).schemaVersion === 1 &&
      typeof (item as Partial<ResultSnapshot>).resultId === 'string',
    )) throw new Error('Invalid result history');
    return (parsed as ResultSnapshot[]).slice(0, RESULT_HISTORY_LIMIT);
  } catch {
    throw new Error('Saved result history is corrupt');
  }
}

export async function loadResult(resultId: string): Promise<ResultSnapshot | null> {
  const results = await loadResults();
  return results.find((result) => result.resultId === resultId) ?? null;
}

export async function saveResult(result: ResultSnapshot, expectedGeneration = captureProgressGeneration()): Promise<ResultSnapshot[]> {
  const action = resultWriteQueue.then(async () => {
    const prior = await loadResults();
    if (prior.some((item) => item.resultId === result.resultId)) return prior;
    const next = [result, ...prior].slice(0, RESULT_HISTORY_LIMIT);
    await writeProgressItem(RESULTS_KEY, JSON.stringify(next), expectedGeneration);
    return next;
  });
  resultWriteQueue = action.then(() => {}, () => {});
  return action;
}
