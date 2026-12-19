import test, { mock } from 'node:test';
import assert from 'node:assert/strict';

const data = new Map<string, string>();
mock.module('@react-native-async-storage/async-storage', { defaultExport: {
  async getItem(key: string) { return data.get(key) ?? null; },
  async getAllKeys() { return [...data.keys()]; },
  async setItem(key: string, value: string) { data.set(key, value); },
  async removeItem(key: string) { data.delete(key); },
  async multiRemove(keys: string[]) { keys.forEach((key) => data.delete(key)); },
} });

test('new installs see onboarding, completion persists, and replay does not clear it', async () => {
  data.clear();
  const onboarding = await import('../src/storage/onboarding');
  assert.equal(await onboarding.shouldShowOnboarding(), true);
  await onboarding.completeOnboarding();
  assert.equal(await onboarding.shouldShowOnboarding(), false);
  const saved = JSON.parse(data.get(onboarding.ONBOARDING_KEY) ?? '{}') as Record<string, unknown>;
  assert.equal(saved.tutorialVersion, onboarding.TUTORIAL_VERSION);
  assert.equal(saved.completed, true);
});

test('existing gameplay progress is not forced through onboarding', async () => {
  data.clear();
  data.set('sumora.analytics.v1', JSON.stringify({ attempts: [{ id: 'win' }], legacyKeys: [], legacyUnknownSolved: 0 }));
  const onboarding = await import('../src/storage/onboarding');
  assert.equal(await onboarding.shouldShowOnboarding(), false);
  assert.equal(JSON.parse(data.get(onboarding.ONBOARDING_KEY) ?? '{}').completed, true);
});

test('progress reset preserves the independent onboarding completion record', async () => {
  data.clear();
  const onboarding = await import('../src/storage/onboarding');
  await onboarding.completeOnboarding();
  data.set('sumora.statistics', JSON.stringify({ puzzlesSolved: 1 }));
  const { resetGameProgress } = await import('../src/storage/resetProgress');
  await resetGameProgress();
  assert.equal(data.has(onboarding.ONBOARDING_KEY), true);
  assert.equal(await onboarding.shouldShowOnboarding(), false);
});

test('corrupt unrelated progress JSON does not falsely grant existing-user migration', async () => {
  data.clear();
  data.set('sumora.analytics.v1', '{corrupt');
  data.set('sumora.statistics', '{corrupt');
  data.set('sumora.results.v1', '{corrupt');
  data.set('sumora.dailyLedger.v1', '{corrupt');
  const onboarding = await import('../src/storage/onboarding');
  assert.equal(await onboarding.shouldShowOnboarding(), true);
  assert.equal(data.has(onboarding.ONBOARDING_KEY), false);
});
