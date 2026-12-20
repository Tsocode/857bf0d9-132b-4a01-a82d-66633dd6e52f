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

test('new installs default to Blast while existing preferences migrate to Classic independently of appearance', async () => {
  const preferences = await import('../src/storage/preferences');
  data.clear();
  const fresh = await preferences.loadPreferences();
  assert.equal(fresh.visualStyle, 'blast');

  const { visualStyle: _visualStyle, ...legacy } = fresh;
  data.set('sumora.preferences.v1', JSON.stringify({ ...legacy, themeMode: 'light', soundEnabled: false }));
  const migrated = await preferences.loadPreferences();
  assert.equal(migrated.visualStyle, 'classic');
  assert.equal(migrated.themeMode, 'light');
  assert.equal(migrated.soundEnabled, false);

  await preferences.updatePreferences({ visualStyle: 'blast' });
  const saved = await preferences.loadPreferences();
  assert.equal(saved.visualStyle, 'blast');
  assert.equal(saved.themeMode, 'light');
  data.clear();
});

test('preferences migrate safely and progress reset preserves settings and unrelated storage', async () => {
  data.set('sumora.theme', 'light');
  data.set('sumora.haptics', 'off');
  data.set('sumora.preferences.practiceDifficulty', 'hard');
  const preferences = await import('../src/storage/preferences');
  const migrated = await preferences.loadPreferences();
  assert.equal(migrated.themeMode, 'light');
  assert.equal(migrated.hapticsEnabled, false);
  assert.equal(migrated.practiceDifficulty, 'hard');

  const updated = await preferences.updatePreferences({ soundEnabled: false, reduceMotion: true });
  assert.equal(updated.soundEnabled, false);
  assert.equal(updated.reduceMotion, true);
  assert.equal(updated.themeMode, 'light');

  data.set('sumora.game.practice.99', '{"saved":true}');
  data.set('sumora.results.v1', '[]');
  data.set('sumora.entitlements.v1', 'verification-record');
  data.set('sumora.monetization.state.v1', 'scheduler-state');
  data.set('third-party.data', 'keep');
  const { captureProgressGeneration, writeProgressItem } = await import('../src/storage/progressWrites');
  const staleGeneration = captureProgressGeneration();
  const { resetGameProgress } = await import('../src/storage/resetProgress');
  await resetGameProgress();
  assert.equal(data.has('sumora.game.practice.99'), false);
  assert.equal(data.has('sumora.results.v1'), false);
  assert.equal(data.has('sumora.preferences.v1'), true);
  assert.equal(data.get('sumora.entitlements.v1'), 'verification-record');
  assert.equal(data.get('sumora.monetization.state.v1'), 'scheduler-state');
  assert.equal(data.get('third-party.data'), 'keep');
  await assert.rejects(writeProgressItem('sumora.statistics', 'stale', staleGeneration), /changed/);

  const { recoverInterruptedProgressReset, PROGRESS_RESET_KEY } = await import('../src/storage/progressWrites');
  data.set('sumora.statistics', 'old');
  data.set(PROGRESS_RESET_KEY, JSON.stringify({ schemaVersion: 1, keys: ['sumora.statistics'] }));
  assert.equal(await recoverInterruptedProgressReset(), true);
  assert.equal(data.has('sumora.statistics'), false);
  assert.equal(data.has(PROGRESS_RESET_KEY), false);
  assert.equal(data.has('sumora.preferences.v1'), true);

  data.set(PROGRESS_RESET_KEY, JSON.stringify({ schemaVersion: 1, keys: ['sumora.preferences.v1'] }));
  await assert.rejects(recoverInterruptedProgressReset(), /corrupt/);
  assert.equal(data.has('sumora.preferences.v1'), true);

  data.set('sumora.preferences.v1', '{invalid');
  await assert.rejects(preferences.loadPreferences(), /corrupt/);
});
