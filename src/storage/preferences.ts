import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Difficulty } from '@/src/game/types';

export const PRACTICE_DIFFICULTY_KEY = 'sumora.preferences.practiceDifficulty';

export async function loadPracticeDifficulty(): Promise<Difficulty | null> {
  const value = await AsyncStorage.getItem(PRACTICE_DIFFICULTY_KEY);
  return value === 'easy' || value === 'medium' || value === 'hard' ? value : null;
}

export async function savePracticeDifficulty(difficulty: Difficulty): Promise<void> {
  await AsyncStorage.setItem(PRACTICE_DIFFICULTY_KEY, difficulty);
}
