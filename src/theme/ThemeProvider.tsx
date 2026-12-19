import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { useColorScheme } from 'react-native';
import { DEFAULT_PREFERENCES, loadPreferences, updatePreferences, type AppPreferences, type ThemeMode } from '@/src/storage/preferences';
import { recoverInterruptedProgressReset } from '@/src/storage/progressWrites';
import { recoverPendingTerminalGames } from '@/src/storage/analytics';
import { blastDarkTheme, blastLightTheme, darkTheme, lightTheme, type ThemeColors, type ThemeName } from './colors';

type ThemeContextValue = {
  theme: ThemeColors;
  isDark: boolean;
  themeName: ThemeName;
  themeMode: ThemeMode;
  preferences: AppPreferences;
  ready: boolean;
  preferenceError: string | null;
  setThemeMode: (name: ThemeMode) => Promise<void>;
  updatePreferences: (patch: Partial<Omit<AppPreferences, 'schemaVersion'>>) => Promise<void>;
  clearPreferenceError: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: PropsWithChildren) {
  const systemScheme = useColorScheme();
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
  const [ready, setReady] = useState(false);
  const [preferenceError, setPreferenceError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        await recoverInterruptedProgressReset();
        await recoverPendingTerminalGames();
      } catch (failure) {
        console.error('Unable to recover saved progress', failure);
        if (active) setPreferenceError('Saved progress recovery needs attention. Retry from Settings.');
      }
      try {
        const saved = await loadPreferences();
        if (active) setPreferences(saved);
      } catch (failure) {
        console.error('Unable to load saved preferences', failure);
        if (active) setPreferenceError('Preferences could not be loaded. Retry or reset settings.');
      } finally {
        if (active) setReady(true);
      }
    })();
    return () => { active = false; };
  }, []);

  const update = useCallback(async (patch: Partial<Omit<AppPreferences, 'schemaVersion'>>) => {
    try {
      const saved = await updatePreferences(patch);
      setPreferences(saved);
      setPreferenceError(null);
    } catch (failure) {
      console.error('Unable to save preferences', failure);
      setPreferenceError('Your preference could not be saved. Please try again.');
      throw failure;
    }
  }, []);

  const setThemeMode = useCallback((themeMode: ThemeMode) => update({ themeMode }), [update]);
  const clearPreferenceError = useCallback(() => setPreferenceError(null), []);
  const themeName = preferences.themeMode === 'system'
    ? systemScheme === 'light' ? 'light' : 'dark'
    : preferences.themeMode;
  const value = useMemo(() => ({
    theme: preferences.visualStyle === 'blast'
      ? themeName === 'dark' ? blastDarkTheme : blastLightTheme
      : themeName === 'dark' ? darkTheme : lightTheme,
    isDark: themeName === 'dark',
    themeName,
    themeMode: preferences.themeMode,
    preferences,
    ready,
    preferenceError,
    setThemeMode,
    updatePreferences: update,
    clearPreferenceError,
  }), [themeName, preferences, ready, preferenceError, setThemeMode, update, clearPreferenceError]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
}

export function usePreferences() {
  const { preferences, ready, preferenceError, updatePreferences } = useTheme();
  return { preferences, ready, preferenceError, updatePreferences };
}
