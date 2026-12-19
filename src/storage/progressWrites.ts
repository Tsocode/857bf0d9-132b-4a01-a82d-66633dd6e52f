import AsyncStorage from '@react-native-async-storage/async-storage';

export const PROGRESS_RESET_KEY = 'sumora.progressReset.pending.v1';
const EXACT_PROGRESS_KEYS = [
  'sumora.statistics',
  'sumora.results.v1',
  'sumora.dailyLedger.v1',
  'sumora.dailyAchievements.v1',
  'sumora.dailyPending.v1',
  'sumora.analytics.v1',
  'sumora.terminalPending.v1',
  'sumora.achievementNotifications.v1',
  'sumora.practice.active.v1',
];

export function isProgressStorageKey(key: string): boolean {
  return EXACT_PROGRESS_KEYS.includes(key) || key.startsWith('sumora.game.');
}

export class ProgressResetError extends Error {
  constructor() {
    super('Progress changed while this operation was in progress.');
    this.name = 'ProgressResetError';
  }
}

let generation = 0;
let resetLock = false;
let blocked = false;
let activeWrites = 0;
let resumeWaiters: (() => void)[] = [];
let drainedWaiters: (() => void)[] = [];

export function captureProgressGeneration(): number {
  return generation;
}

function notifyDrained() {
  if (activeWrites === 0) drainedWaiters.splice(0).forEach((resolve) => resolve());
}

export async function writeProgressItem(key: string, value: string, expectedGeneration = generation): Promise<void> {
  while (resetLock) await new Promise<void>((resolve) => resumeWaiters.push(resolve));
  if (blocked || expectedGeneration !== generation || await AsyncStorage.getItem(PROGRESS_RESET_KEY) !== null) {
    throw new ProgressResetError();
  }
  activeWrites += 1;
  try {
    if (expectedGeneration !== generation || blocked) throw new ProgressResetError();
    await AsyncStorage.setItem(key, value);
  } finally {
    activeWrites -= 1;
    notifyDrained();
  }
}

export async function removeProgressItem(key: string, expectedGeneration = generation): Promise<void> {
  while (resetLock) await new Promise<void>((resolve) => resumeWaiters.push(resolve));
  if (blocked || expectedGeneration !== generation || await AsyncStorage.getItem(PROGRESS_RESET_KEY) !== null) {
    throw new ProgressResetError();
  }
  activeWrites += 1;
  try {
    if (expectedGeneration !== generation || blocked) throw new ProgressResetError();
    await AsyncStorage.removeItem(key);
  } finally {
    activeWrites -= 1;
    notifyDrained();
  }
}

export async function withProgressReset<T>(operation: () => Promise<T>): Promise<T> {
  if (resetLock) throw new Error('A progress reset is already in progress.');
  resetLock = true;
  blocked = true;
  generation += 1;
  if (activeWrites) await new Promise<void>((resolve) => drainedWaiters.push(resolve));
  try {
    const result = await operation();
    blocked = false;
    return result;
  } finally {
    resetLock = false;
    resumeWaiters.splice(0).forEach((resolve) => resolve());
  }
}

export async function recoverInterruptedProgressReset(): Promise<boolean> {
  const raw = await AsyncStorage.getItem(PROGRESS_RESET_KEY);
  if (raw === null) return false;
  let state: { schemaVersion: number; keys: string[] };
  try {
    state = JSON.parse(raw) as { schemaVersion: number; keys: string[] };
  } catch {
    blocked = true;
    throw new Error('The saved progress reset record is corrupt.');
  }
  if (!state || state.schemaVersion !== 1 || !Array.isArray(state.keys) ||
      !state.keys.every((key) => typeof key === 'string' && isProgressStorageKey(key))) {
    blocked = true;
    throw new Error('The saved progress reset record is corrupt.');
  }
  await withProgressReset(async () => {
    await AsyncStorage.multiRemove(state.keys);
    await AsyncStorage.removeItem(PROGRESS_RESET_KEY);
  });
  return true;
}
