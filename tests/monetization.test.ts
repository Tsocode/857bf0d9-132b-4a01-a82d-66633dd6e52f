import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isInterstitialEligible } from '../src/services/monetization/policy';
import { monetizationConfig } from '../src/services/monetization/config';

const eligibleContext = {
  completedEligibleGames: 4,
  firstApplicationSession: false,
  onboarding: false,
  activeGameplay: false,
  activeGesture: false,
  adRemovalActive: false,
  consentGranted: true,
  lastShownAt: null,
  now: 200_000,
};

test('interstitial policy requires the fourth eligible completion and all safe gates', () => {
  assert.equal(isInterstitialEligible(eligibleContext), true);
  assert.equal(isInterstitialEligible({ ...eligibleContext, completedEligibleGames: 3 }), false);
  assert.equal(isInterstitialEligible({ ...eligibleContext, firstApplicationSession: true }), false);
  assert.equal(isInterstitialEligible({ ...eligibleContext, onboarding: true }), false);
  assert.equal(isInterstitialEligible({ ...eligibleContext, activeGameplay: true }), false);
  assert.equal(isInterstitialEligible({ ...eligibleContext, activeGesture: true }), false);
  assert.equal(isInterstitialEligible({ ...eligibleContext, adRemovalActive: true }), false);
  assert.equal(isInterstitialEligible({ ...eligibleContext, consentGranted: false }), false);
});

test('interstitial interval is enforced and all native monetization stays disabled until configured', () => {
  assert.equal(isInterstitialEligible({ ...eligibleContext, lastShownAt: 20_001 }), false);
  assert.equal(isInterstitialEligible({ ...eligibleContext, lastShownAt: 20_000 }), true);
  assert.equal(monetizationConfig.adsEnabled, false);
  assert.equal(monetizationConfig.purchasesEnabled, false);
  assert.equal(monetizationConfig.productionEnabled, false);
  assert.equal(monetizationConfig.productId, 'tallyblast_plus_lifetime');
  assert.equal(monetizationConfig.verificationUrl, null);
  assert.equal(monetizationConfig.entitlementUrl, null);
});

test('native ad configuration uses test application IDs and delays measurement', () => {
  const app = JSON.parse(readFileSync('app.json', 'utf8')) as {
    expo: { plugins: (string | [string, Record<string, unknown>])[] };
  };
  const plugin = app.expo.plugins.find((item) => Array.isArray(item) && item[0] === 'react-native-google-mobile-ads');
  assert.ok(Array.isArray(plugin));
  assert.equal(plugin[1].androidAppId, 'ca-app-pub-3940256099942544~3347511713');
  assert.equal(plugin[1].iosAppId, 'ca-app-pub-3940256099942544~1458002511');
  assert.equal(plugin[1].delayAppMeasurementInit, true);
});
