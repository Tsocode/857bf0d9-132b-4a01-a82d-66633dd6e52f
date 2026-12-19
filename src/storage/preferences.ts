import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Difficulty } from '@/src/game/types';

export const PREFERENCES_KEY = 'sumora.preferences.v1';
export const LEGACY_THEME_KEY = 'sumora.theme';
export const LEGACY_HAPTICS_KEY = 'sumora.haptics';
export const PRACTICE_DIFFICULTY_KEY = 'sumora.preferences.practiceDifficulty';

export type ThemeMode = 'light' | 'dark' | 'system';
export type VisualStyle = 'blast' | 'classic';
export type AppPreferences = {
  schemaVersion: 1;
  themeMode: ThemeMode;
  visualStyle: VisualStyle;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  reduceMotion: boolean;
  practiceDifficulty: Difficulty;
  confirmRestart: boolean;
  showSelectionTotal: boolean;
};

export const DEFAULT_PREFERENCES: AppPreferences = {
  schemaVersion: 1,
  themeMode: 'dark',
  visualStyle: 'blast',
  soundEnabled: true,
  hapticsEnabled: true,
  reduceMotion: false,
  practiceDifficulty: 'medium',
  confirmRestart: true,
  showSelectionTotal: true,
};

export function resolveThemeName(mode: ThemeMode, systemScheme: 'light' | 'dark' | null): 'light' | 'dark' {
  return mode === 'system' ? systemScheme === 'light' ? 'light' : 'dark' : mode;
}

export function effectiveReducedMotion(userPreference: boolean, systemPreference: boolean): boolean {
  return userPreference || systemPreference;
}

const isPreferences = (value: unknown): value is AppPreferences => {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return item.schemaVersion === 1 &&
    (item.themeMode === 'light' || item.themeMode === 'dark' || item.themeMode === 'system') &&
    (item.visualStyle === 'blast' || item.visualStyle === 'classic') &&
    typeof item.soundEnabled === 'boolean' && typeof item.hapticsEnabled === 'boolean' &&
    typeof item.reduceMotion === 'boolean' &&
    (item.practiceDifficulty === 'easy' || item.practiceDifficulty === 'medium' || item.practiceDifficulty === 'hard') &&
    typeof item.confirmRestart === 'boolean' && typeof item.showSelectionTotal === 'boolean';
};

let queue: Promise<void> = Promise.resolve();
let cached: AppPreferences | null = null;

function enqueue<T>(operation: () => Promise<T>): Promise<T> {
  const action = queue.then(operation);
  queue = action.then(() => {}, () => {});
  return action;
}

async function write(value: AppPreferences): Promise<void> {
  await AsyncStorage.setItem(PREFERENCES_KEY, JSON.stringify(value));
  cached = value;
  if (value.themeMode !== 'system') await AsyncStorage.setItem(LEGACY_THEME_KEY, value.themeMode);
  await AsyncStorage.setItem(LEGACY_HAPTICS_KEY, value.hapticsEnabled ? 'on' : 'off');
  await AsyncStorage.setItem(PRACTICE_DIFFICULTY_KEY, value.practiceDifficulty);
}

async function loadFromStorage(): Promise<AppPreferences> {
  const raw = await AsyncStorage.getItem(PREFERENCES_KEY);
  if (raw !== null) {
    let parsed: unknown;
    try { parsed = JSON.parse(raw); } catch { throw new Error('Saved preferences are corrupt'); }
    if (!parsed || typeof parsed !== 'object') throw new Error('Saved preferences are corrupt');
    const record = parsed as Record<string, unknown>;
    const migrated = { ...record, visualStyle: record.visualStyle === undefined ? 'classic' : record.visualStyle };
    if (!isPreferences(migrated)) throw new Error('Saved preferences are corrupt');
    cached = migrated;
    return migrated;
  }

  const [theme, haptics, practiceDifficulty, keys] = await Promise.all([
    AsyncStorage.getItem(LEGACY_THEME_KEY),
    AsyncStorage.getItem(LEGACY_HAPTICS_KEY),
    AsyncStorage.getItem(PRACTICE_DIFFICULTY_KEY),
    AsyncStorage.getAllKeys(),
  ]);
  const migrated: AppPreferences = {
    ...DEFAULT_PREFERENCES,
    visualStyle: keys.some((key) => key.startsWith('sumora.')) ? 'classic' : 'blast',
    themeMode: theme === 'light' || theme === 'dark' ? theme : 'dark',
    hapticsEnabled: haptics !== 'off',
    practiceDifficulty: practiceDifficulty === 'easy' || practiceDifficulty === 'medium' || practiceDifficulty === 'hard'
      ? practiceDifficulty : 'medium',
  };
  await write(migrated);
  return migrated;
}

export function loadPreferences(): Promise<AppPreferences> {
  return enqueue(() => loadFromStorage());
}

export function updatePreferences(patch: Partial<Omit<AppPreferences, 'schemaVersion'>>): Promise<AppPreferences> {
  return enqueue(async () => {
    const current = cached ?? await loadFromStorage();
    const next = { ...current, ...patch, schemaVersion: 1 as const };
    if (!isPreferences(next)) throw new Error('Invalid preference update');
    await write(next);
    return next;
  });
}

export function resetPreferences(): Promise<AppPreferences> {
  return enqueue(async () => {
    await write(DEFAULT_PREFERENCES);
    return DEFAULT_PREFERENCES;
  });
}

export function loadPracticeDifficulty(): Promise<Difficulty | null> {
  return loadPreferences().then((preferences) => preferences.practiceDifficulty);
}

export async function savePracticeDifficulty(difficulty: Difficulty): Promise<void> {
  await updatePreferences({ practiceDifficulty: difficulty });
}

export function cachedPreferences(): AppPreferences | null {
  return cached;
}
