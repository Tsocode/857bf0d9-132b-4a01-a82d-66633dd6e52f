import AsyncStorage from '@react-native-async-storage/async-storage';

export const ONBOARDING_KEY = 'sumora.onboarding.v1';
export const TUTORIAL_VERSION = 1;

type OnboardingRecord = {
  schemaVersion: 1;
  tutorialVersion: number;
  completed: boolean;
};

function isOnboardingRecord(value: unknown): value is OnboardingRecord {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return record.schemaVersion === 1 &&
    Number.isInteger(record.tutorialVersion) &&
    (record.tutorialVersion as number) > 0 &&
    typeof record.completed === 'boolean';
}

async function hasEstablishedProgress(): Promise<boolean> {
  const [analyticsRaw, statisticsRaw, resultsRaw, ledgerRaw, practiceRaw, keys] = await Promise.all([
    AsyncStorage.getItem('sumora.analytics.v1'),
    AsyncStorage.getItem('sumora.statistics'),
    AsyncStorage.getItem('sumora.results.v1'),
    AsyncStorage.getItem('sumora.dailyLedger.v1'),
    AsyncStorage.getItem('sumora.practice.active.v1'),
    AsyncStorage.getAllKeys(),
  ]);

  if (keys.some((key) => key.startsWith('sumora.game.'))) return true;
  if (practiceRaw !== null) return true;

  let analytics: unknown = null;
  let statistics: unknown = null;
  let results: unknown = null;
  let ledger: unknown = null;
  try { if (analyticsRaw !== null) analytics = JSON.parse(analyticsRaw); } catch { analytics = null; }
  try { if (statisticsRaw !== null) statistics = JSON.parse(statisticsRaw); } catch { statistics = null; }
  try { if (resultsRaw !== null) results = JSON.parse(resultsRaw); } catch { results = null; }
  try { if (ledgerRaw !== null) ledger = JSON.parse(ledgerRaw); } catch { ledger = null; }

  if (analytics && typeof analytics === 'object' && Array.isArray((analytics as { attempts?: unknown }).attempts) &&
      ((analytics as { attempts: unknown[] }).attempts.length > 0 ||
        ((analytics as { legacyKeys?: unknown }).legacyKeys instanceof Array &&
          (analytics as { legacyKeys: unknown[] }).legacyKeys.length > 0) ||
        Number((analytics as { legacyUnknownSolved?: unknown }).legacyUnknownSolved) > 0)) return true;

  if (statistics && typeof statistics === 'object') {
    const saved = statistics as { puzzlesSolved?: unknown; bestScore?: unknown; dayStreak?: unknown; completedPuzzles?: unknown };
    if (Number(saved.puzzlesSolved) > 0 || Number(saved.bestScore) > 0 || Number(saved.dayStreak) > 0 ||
        (Array.isArray(saved.completedPuzzles) && saved.completedPuzzles.length > 0)) return true;
  }

  if (Array.isArray(results) && results.length > 0) return true;

  return !!ledger && typeof ledger === 'object' && Object.keys(ledger).length > 0;
}

async function readRecord(): Promise<OnboardingRecord | null> {
  const raw = await AsyncStorage.getItem(ONBOARDING_KEY);
  if (raw === null) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new Error('Saved onboarding status is corrupt');
  }
  if (!isOnboardingRecord(value)) throw new Error('Saved onboarding status is corrupt');
  return value;
}

export async function shouldShowOnboarding(): Promise<boolean> {
  const record = await readRecord();
  if (record?.completed) return false;
  if (await hasEstablishedProgress()) {
    await completeOnboarding();
    return false;
  }
  return true;
}

export async function completeOnboarding(): Promise<void> {
  await AsyncStorage.setItem(ONBOARDING_KEY, JSON.stringify({
    schemaVersion: 1,
    tutorialVersion: TUTORIAL_VERSION,
    completed: true,
  } satisfies OnboardingRecord));
}
