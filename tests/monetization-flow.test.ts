import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { applyRewardedHint, canGrantBonusHint, type HintGrantState } from '../src/services/monetization/hints';
import { isInterstitialEligible } from '../src/services/monetization/policy';
import {
  getStorePurchaseState,
  isSecureVerifierConfiguration,
  isVerifiedEntitlementActive,
  mapStorePurchaseError,
  parseVerifiedPurchase,
} from '../src/services/monetization/purchasePolicy';

const interstitialContext = {
  completedEligibleGames: 4,
  firstApplicationSession: false,
  onboarding: false,
  activeGameplay: false,
  activeGesture: false,
  adRemovalActive: false,
  consentGranted: true,
  lastShownAt: null,
  now: 300_000,
};

test('interstitial scheduling suppresses unsafe and first-session placements and enforces the cooldown', () => {
  assert.equal(isInterstitialEligible(interstitialContext), true);
  assert.equal(isInterstitialEligible({ ...interstitialContext, firstApplicationSession: true }), false);
  assert.equal(isInterstitialEligible({ ...interstitialContext, onboarding: true }), false);
  assert.equal(isInterstitialEligible({ ...interstitialContext, activeGameplay: true }), false);
  assert.equal(isInterstitialEligible({ ...interstitialContext, activeGesture: true }), false);
  assert.equal(isInterstitialEligible({ ...interstitialContext, adRemovalActive: true }), false);
  assert.equal(isInterstitialEligible({ ...interstitialContext, consentGranted: false }), false);
  assert.equal(isInterstitialEligible({ ...interstitialContext, completedEligibleGames: 3 }), false);
  assert.equal(isInterstitialEligible({ ...interstitialContext, lastShownAt: 120_001 }), false);
  assert.equal(isInterstitialEligible({ ...interstitialContext, lastShownAt: 120_000 }), true);
});

test('reward callbacks are bounded, one-shot, attempt-scoped, require an earned event, and leave play unaffected offline', () => {
  const initial: HintGrantState = { attemptId: 'attempt-a', rewardedHintsGranted: 0, adRemovalActive: false };
  assert.equal(canGrantBonusHint(initial), true);
  assert.equal(applyRewardedHint(initial, 'attempt-a', false, 'event-1', new Set()).granted, false);
  assert.equal(applyRewardedHint(initial, 'attempt-old', true, 'event-1', new Set()).granted, false);

  const first = applyRewardedHint(initial, 'attempt-a', true, 'event-1', new Set());
  assert.equal(first.granted, true);
  assert.equal(first.next.rewardedHintsGranted, 1);
  assert.equal(applyRewardedHint(first.next, 'attempt-a', true, 'event-1', new Set(['event-1'])).granted, false);

  const second = applyRewardedHint(first.next, 'attempt-a', true, 'event-2', new Set(['event-1']));
  assert.equal(second.granted, true);
  assert.equal(canGrantBonusHint(second.next), false);
  assert.equal(applyRewardedHint(second.next, 'attempt-a', true, 'event-3', new Set()).granted, false);
});

test('purchase flow keeps pending/cancelled distinct and rejects mock or mismatched verifier evidence', () => {
  assert.equal(getStorePurchaseState('pending'), 'purchase-pending');
  assert.equal(getStorePurchaseState('purchased'), 'verification-pending');
  assert.equal(mapStorePurchaseError('user-cancelled'), 'purchase-cancelled');
  assert.equal(mapStorePurchaseError('service-error'), 'purchase-failed');
  assert.equal(isSecureVerifierConfiguration(true, 'https://verify.example/verify', 'https://verify.example/entitlement'), true);
  assert.equal(isSecureVerifierConfiguration(true, 'http://verify.example/verify', 'https://verify.example/entitlement'), false);
  assert.equal(isSecureVerifierConfiguration(false, 'https://verify.example/verify', 'https://verify.example/entitlement'), false);

  const verified = parseVerifiedPurchase({
    verified: true,
    active: true,
    productId: 'tallyblast_plus_lifetime',
    transactionId: 'tx-1',
    evidenceToken: 'server-signed-evidence',
    expiresAt: Date.now() + 60_000,
  }, 'tallyblast_plus_lifetime', 'tx-1');
  assert.equal(isVerifiedEntitlementActive(verified), true);
  assert.throws(() => parseVerifiedPurchase({
    verified: false,
    active: true,
    productId: 'tallyblast_plus_lifetime',
    transactionId: 'tx-1',
    evidenceToken: 'editable-local-value',
    expiresAt: Date.now() + 60_000,
  }, 'tallyblast_plus_lifetime', 'tx-1'));
  assert.throws(() => parseVerifiedPurchase({
    verified: true,
    active: true,
    productId: 'another-product',
    transactionId: 'tx-1',
    evidenceToken: 'server-signed-evidence',
    expiresAt: Date.now() + 60_000,
  }, 'tallyblast_plus_lifetime', 'tx-1'));
});

test('scheduler persists counted attempts once and preserves first-session state', async () => {
  const values = new Map<string, string>();
  mock.module('@react-native-async-storage/async-storage', { defaultExport: {
    async getItem(key: string) { return values.get(key) ?? null; },
    async setItem(key: string, value: string) { values.set(key, value); },
  } });
  const scheduler = await import('../src/services/monetization/session');
  values.clear();
  assert.equal(await scheduler.initializeMonetizationSession(), true);
  assert.equal(scheduler.isFirstApplicationSession(), true);

  const first = await scheduler.recordEligibleCompletion('attempt-1', false);
  assert.deepEqual(first, { count: 0, firstSession: true, isNew: true });
  const duplicate = await scheduler.recordEligibleCompletion('attempt-1', true);
  assert.deepEqual(duplicate, { count: 0, firstSession: true, isNew: false });
  assert.equal(await scheduler.initializeMonetizationSession(), false);
  const secondSession = await scheduler.recordEligibleCompletion('attempt-2', true);
  assert.deepEqual(secondSession, { count: 1, firstSession: false, isNew: true });
  assert.equal(await scheduler.claimInterstitialAttempt('attempt-2'), true);
  assert.equal(await scheduler.claimInterstitialAttempt('attempt-2'), false);
  await scheduler.recordInterstitialShown(123_456);
  assert.equal(await scheduler.getLastInterstitialShownAt(), 123_456);
  assert.equal(values.has('sumora.monetization.state.v1'), true);
});
