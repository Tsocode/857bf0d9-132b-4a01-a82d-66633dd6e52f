import AsyncStorage from '@react-native-async-storage/async-storage';

import type { PuzzleGameState } from '@/src/game/types';

const STORAGE_PREFIX = 'sumora.game.';
let saveQueue: Promise<void> = Promise.resolve();

export function stateKey(mode: 'daily' | 'practice', seed: number): string {
  return `${STORAGE_PREFIX}${mode}.${seed}`;
}

export async function saveGameState(state: PuzzleGameState): Promise<void> {
  const key = stateKey(state.mode, state.seed);
  const serialized = JSON.stringify(state);
  const action = saveQueue.then(() => AsyncStorage.setItem(key, serialized));
  saveQueue = action.catch(() => {});
  await action;
}

export async function loadGameState(mode: 'daily' | 'practice', seed: number): Promise<PuzzleGameState | null> {
  const stored = await AsyncStorage.getItem(stateKey(mode, seed));
  if (!stored) return null;
  try {
    const parsed = JSON.parse(stored) as PuzzleGameState;
    if (parsed.mode !== mode || parsed.seed !== seed) throw new Error('Saved puzzle does not match its key');
    return parsed;
  } catch {
    throw new Error('Saved puzzle data is corrupt');
  }
}
