import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Difficulty } from '@/src/game/types';
import { captureProgressGeneration, removeProgressItem, writeProgressItem } from './progressWrites';

export const PRACTICE_SESSION_KEY = 'sumora.practice.active.v1';
export const PRACTICE_SESSION_SCHEMA = 1;

export type PracticeSessionPointer = {
  seed: number;
  difficulty: Difficulty;
  updatedAt: number;
  status: 'unfinished';
  schemaVersion: number;
};

export async function loadPracticeSession(): Promise<PracticeSessionPointer | null> {
  const stored = await AsyncStorage.getItem(PRACTICE_SESSION_KEY);
  if (!stored) return null;
  try {
    const parsed = JSON.parse(stored) as Partial<PracticeSessionPointer>;
    if (
      parsed.schemaVersion !== PRACTICE_SESSION_SCHEMA ||
      parsed.status !== 'unfinished' ||
      typeof parsed.seed !== 'number' ||
      typeof parsed.updatedAt !== 'number' ||
      (parsed.difficulty !== 'easy' && parsed.difficulty !== 'medium' && parsed.difficulty !== 'hard')
    ) return null;
    return parsed as PracticeSessionPointer;
  } catch {
    return null;
  }
}

export async function savePracticeSession(seed: number, difficulty: Difficulty, expectedGeneration = captureProgressGeneration()): Promise<void> {
  await writeProgressItem(PRACTICE_SESSION_KEY, JSON.stringify({
    seed,
    difficulty,
    updatedAt: Date.now(),
    status: 'unfinished',
    schemaVersion: PRACTICE_SESSION_SCHEMA,
  } satisfies PracticeSessionPointer), expectedGeneration);
}

export async function clearPracticeSession(expectedGeneration = captureProgressGeneration()): Promise<void> {
  await removeProgressItem(PRACTICE_SESSION_KEY, expectedGeneration);
}
