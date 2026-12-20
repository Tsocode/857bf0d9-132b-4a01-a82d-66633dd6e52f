import AsyncStorage from '@react-native-async-storage/async-storage';
import { monetizationConfig } from './config';

export const MONETIZATION_STATE_KEY = 'sumora.monetization.state.v1';
const MAX_TRACKED_ATTEMPTS = 256;

type MonetizationState = {
  schemaVersion: 1;
  applicationSessions: number;
  eligibleCompletedGames: number;
  lastInterstitialAt: number | null;
  completedAttemptIds: string[];
  attemptedInterstitialIds: string[];
};

const emptyState: MonetizationState = {
  schemaVersion: 1,
  applicationSessions: 0,
  eligibleCompletedGames: 0,
  lastInterstitialAt: null,
  completedAttemptIds: [],
  attemptedInterstitialIds: [],
};

let stateQueue: Promise<void> = Promise.resolve();
let firstApplicationSession: boolean | null = null;
let sessionInitialization: Promise<boolean> | null = null;

async function loadState(): Promise<MonetizationState> {
  const raw = await AsyncStorage.getItem(MONETIZATION_STATE_KEY);
  if (raw === null) return { ...emptyState };
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new Error('Saved monetization scheduling data is corrupt.');
  }
  if (!value || typeof value !== 'object') throw new Error('Saved monetization scheduling data is corrupt.');
  const saved = value as Partial<MonetizationState>;
  if (saved.schemaVersion !== 1 || !Number.isInteger(saved.applicationSessions) ||
      (saved.applicationSessions as number) < 0 || !Number.isInteger(saved.eligibleCompletedGames) ||
      (saved.eligibleCompletedGames as number) < 0 ||
      !(saved.lastInterstitialAt === null || (typeof saved.lastInterstitialAt === 'number' && Number.isFinite(saved.lastInterstitialAt))) ||
      !Array.isArray(saved.completedAttemptIds) || !saved.completedAttemptIds.every((id) => typeof id === 'string') ||
      !Array.isArray(saved.attemptedInterstitialIds) || !saved.attemptedInterstitialIds.every((id) => typeof id === 'string')) {
    throw new Error('Saved monetization scheduling data is corrupt.');
  }
  return saved as MonetizationState;
}

async function updateState<T>(update: (current: MonetizationState) => { state: MonetizationState; result: T }): Promise<T> {
  const operation = stateQueue.then(async () => {
    const current = await loadState();
    const updated = update(current);
    await AsyncStorage.setItem(MONETIZATION_STATE_KEY, JSON.stringify(updated.state));
    return updated.result;
  });
  stateQueue = operation.then(() => undefined, () => undefined);
  return operation;
}

export function initializeMonetizationSession(): Promise<boolean> {
  if (sessionInitialization) return sessionInitialization;
  sessionInitialization = updateState((current) => {
    const first = current.applicationSessions === 0;
    return {
      state: { ...current, applicationSessions: current.applicationSessions + 1 },
      result: first,
    };
  }).then((first) => {
    firstApplicationSession = first;
    return first;
  }).finally(() => {
    sessionInitialization = null;
  });
  return sessionInitialization;
}

export function isFirstApplicationSession(): boolean {
  return firstApplicationSession !== false;
}

export async function recordEligibleCompletion(
  attemptId: string,
  eligibleForAds = true,
): Promise<{ count: number; firstSession: boolean; isNew: boolean }> {
  if (!attemptId) throw new Error('A completed attempt ID is required.');
  if (firstApplicationSession === null) await initializeMonetizationSession();
  return updateState<{ count: number; firstSession: boolean; isNew: boolean }>((current) => {
    if (current.completedAttemptIds.includes(attemptId)) {
      return {
        state: current,
        result: {
          count: current.eligibleCompletedGames,
          firstSession: firstApplicationSession ?? true,
          isNew: false,
        },
      };
    }
    const completedAttemptIds = [...current.completedAttemptIds, attemptId].slice(-MAX_TRACKED_ATTEMPTS);
    const state = {
      ...current,
      eligibleCompletedGames: current.eligibleCompletedGames + (eligibleForAds ? 1 : 0),
      completedAttemptIds,
    };
    return {
      state,
      result: {
        count: state.eligibleCompletedGames,
        firstSession: firstApplicationSession ?? true,
        isNew: true,
      },
    };
  });
}

export async function claimInterstitialAttempt(attemptId: string): Promise<boolean> {
  if (!attemptId) return false;
  return updateState((current) => {
    if (current.attemptedInterstitialIds.includes(attemptId)) return { state: current, result: false };
    return {
      state: {
        ...current,
        attemptedInterstitialIds: [...current.attemptedInterstitialIds, attemptId].slice(-MAX_TRACKED_ATTEMPTS),
      },
      result: true,
    };
  });
}

export async function recordInterstitialShown(timestamp: number): Promise<void> {
  if (!Number.isFinite(timestamp)) throw new Error('A valid interstitial timestamp is required.');
  await updateState((current) => ({
    state: { ...current, lastInterstitialAt: timestamp },
    result: undefined,
  }));
}

export async function getLastInterstitialShownAt(): Promise<number | null> {
  const state = await loadState();
  return state.lastInterstitialAt;
}

export function getInterstitialPolicy() {
  return {
    frequency: monetizationConfig.interstitialEveryEligibleGames,
    minimumIntervalMs: monetizationConfig.interstitialMinimumIntervalMs,
  };
}
