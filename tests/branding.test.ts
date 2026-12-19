import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BRAND } from '../src/theme/config';

test('display branding matches app configuration while retaining the existing Android identifier', () => {
  const config = JSON.parse(readFileSync('app.json', 'utf8')) as {
    expo: { name: string; version: string; ios: { bundleIdentifier: string }; android: { package: string } };
  };
  assert.equal(config.expo.name, BRAND.name);
  assert.equal(config.expo.version, '1.0');
  assert.equal(config.expo.ios.bundleIdentifier, BRAND.iosBundleIdentifier);
  assert.equal(config.expo.android.package, 'com.sumora.app');
});
