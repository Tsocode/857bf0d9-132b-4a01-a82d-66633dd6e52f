# Tally Blast final monetization handover

## Status

The native monetization integration and its safety gates are implemented, but
production monetization is **not enabled or release-ready**. No real ad,
consent form, purchase, restore, refund, revocation, or native-device flow was
verified. Web remains playable and does not attempt native monetization.

The app remains identified as **Tally Blast**, iOS bundle ID
`com.tallyblast.app`, SKU `TALLYBLAST-IOS-001`, version `1.0`, slug
`tally-blast`, and URL scheme `tallyblast`. The existing Android package is
still `com.sumora.app`; no Play Console registration or migration approval was
available to confirm that changing it to `com.tallyblast.app` is safe. The
repository has no EAS project ID or owner association.

## Implemented

- **Ads and consent:** Google UMP gates native ad initialization and requests.
  The Privacy screen exposes UMP privacy options when required. Web and
  unsupported environments use non-native adapters. Consent decline, SDK
  failure, timeout, and unavailable inventory do not block play.
- **Ad policy:** No banner or app-open ads. Rewarded hints require the native
  earned-reward event and are capped at two bonus hints per attempt in addition
  to three free hints. Interstitials are considered only after results, every
  fourth eligible completed game, outside the first application session, with
  onboarding/gameplay/gesture/Plus/consent suppression and a 180-second
  minimum interval. Attempt IDs and ad state are persisted to prevent
  duplicate counting or repeated scheduling.
- **Plus billing:** `expo-iap` handles StoreKit/Google Play one-time
  non-consumable transactions for `tallyblast_plus_lifetime`. The app uses the
  localized store price; the proposed US $2.99 price is not hard-coded.
  Pending, cancellation, failure, restore, duplicate callback, and transaction
  completion flows are represented. Pending state is surfaced without claiming
  an entitlement; cancel/failure returns the purchase control to a retryable
  state. A transaction is finished only after the HTTPS verifier confirms it
  and entitlement evidence is saved. Restore revalidates existing evidence and
  does not erase it merely because the store returns no purchase.
- **Entitlement trust:** An editable local flag cannot grant Plus. The app
  requires HTTPS verification and refresh endpoints, validates the matching
  product/transaction, `verified: true`, active state, a future expiry, and
  server-issued evidence. Cached evidence is revalidated online; invalid,
  expired, inactive, refunded, or revoked evidence does not grant access.
  Durable idempotency and store-notification handling remain backend duties.
- **Provider boundary:** Native store calls are isolated in platform-specific
  `nativeStoreAdapter` modules, separate from purchase orchestration and
  verification. This keeps future approved providers extensible without
  adding unused SDKs. Apple Pay, Google Pay, PayPal, and Huawei AppGallery
  billing are not implemented or enabled.
- **Plus screen:** Retains the themed crown/cards, displays store-localized
  pricing only when available, provides restore and free-play actions, and
  does not present mock purchase success.
- **Data continuity:** Existing `sumora.*` progress, deterministic daily
  puzzle seeds, preferences, onboarding records, and statistics were not
  migrated or reset. `sumora.entitlements.v1` and
  `sumora.monetization.state.v1` remain separate from the progress-reset
  allowlist; regression coverage verifies both survive a progress reset.

## Production and development configuration

All production switches are currently off and the checked-in AdMob app IDs are
Google's official test IDs. Dynamic Expo config rejects a production-ad
configuration that still uses test app IDs. Development builds use Google's
official rewarded and interstitial test unit IDs. Production ads require:

```text
EXPO_PUBLIC_ADS_PRODUCTION=true
EXPO_PUBLIC_ADMOB_IOS_APP_ID
EXPO_PUBLIC_ADMOB_ANDROID_APP_ID
EXPO_PUBLIC_ADMOB_REWARDED_IOS
EXPO_PUBLIC_ADMOB_INTERSTITIAL_IOS
EXPO_PUBLIC_ADMOB_REWARDED_ANDROID
EXPO_PUBLIC_ADMOB_INTERSTITIAL_ANDROID
```

Production billing remains disabled unless all of the following are configured:

```text
EXPO_PUBLIC_PURCHASES_PRODUCTION=true
EXPO_PUBLIC_TALLYBLAST_PLUS_PRODUCT_ID=tallyblast_plus_lifetime
EXPO_PUBLIC_IAP_VERIFICATION_URL=https://<owner-domain>/v1/purchases/verify
EXPO_PUBLIC_IAP_ENTITLEMENT_URL=https://<owner-domain>/v1/purchases/refresh
```

These are public identifiers/URLs, not secrets. Apple private keys, Google
service-account credentials, and other signing material must stay on the
owner-controlled verifier. The verifier must validate Apple/Google transactions,
store purchase state durably and idempotently, reject pending/refunded/revoked
transactions, and process App Store Server Notifications and Google Play
Real-time Developer Notifications (or equivalent reconciliation). A
self-hosted HTTPS verifier is supported; no paid verification vendor is
required by this implementation.

## SDK and privacy review

Installed versions: Expo `58.1.4`, React Native `0.88.2`, `expo-iap` `6.7.4`,
and `react-native-google-mobile-ads` `17.6.1`.

The installed AdMob wrapper's Android manifest declares `INTERNET`,
`WAKE_LOCK`, and `ACCESS_NETWORK_STATE`; the Expo IAP Android manifest declares
`com.android.vending.BILLING`. The AdMob wrapper's iOS privacy manifest declares
UserDefaults access with reason `CA92.1`. These are package-level declarations,
not a final merged native permission/privacy audit. Google services and
transitive dependencies may process identifiers, diagnostics, consent, and ad
delivery/interaction data depending on configuration and region. Review the
generated iOS privacy manifests, merged Android manifest (including
transitive permissions), actual SDK data flows, App Store privacy labels,
Google Play Data safety, and policy wording against the exact release build.

The audience classification (children, mixed audience, or general audience),
regional consent messages, retention periods, owner contact details, and
privacy-policy approval require owner/legal review. The in-repository policy is
a draft, not approved for publication.

## Validation evidence

| Check | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm test` | **52 passed, 0 failed** |
| `npm run lint` | Passed |
| `npx expo install --check` | Dependencies up to date |
| `npx expo-doctor` | **20/20 passed** |
| `npx expo export --platform web` | Passed |
| `git diff --check` and `git diff --cached --check` | Passed; Git reported the existing LF-to-CRLF warning for `app.json` |
| Standalone runtime validation | **5/5 assertions passed**: typecheck, tests, lint, web export, and HTTP 200 from the web app. Process cleanup succeeded. |

The standalone runner's test-output parser did not extract counts (it reported
zero parsed tests), but its test command exited successfully; the separate
`npm test` run above confirmed all 52 tests passed. The first standalone run
timed out during `npm ci` because the plan omitted its setup timeout. The plan
was corrected to the schema's 600-second install timeout and replayed
successfully. Its result is saved at
`.tsupgrader/runtime-validation/standalone-result.json`.

These are automated/local checks and mocked service tests, not proof of real
native SDK behavior. No iOS or Android native build/device test, live Google
consent/ad request, sandbox purchase, store restore, refund, or revocation test
was performed. The runtime HTTP probe only confirmed that the web app served
successfully; no native interaction or screenshot was recorded.

## Owner actions and release blockers

1. Confirm the Android Play listing and decide whether `com.sumora.app` must be
   retained or a new `com.tallyblast.app` application/migration is approved.
   Confirm or create the EAS project and signing credentials.
2. Register the AdMob iOS/Android apps and rewarded/interstitial units;
   configure and publish UMP messages and approve the audience classification.
3. Accept the Apple Paid Applications Agreement; complete banking/tax setup;
   create the non-consumable product and configure sandbox testers.
4. Confirm the Android package, create the matching Play one-time product,
   configure localized pricing, payments profile, and internal test accounts.
5. Deploy and security-review the HTTPS verifier, set up Apple/Google server
   notifications/reconciliation, and test transaction idempotency and refund
   revocation handling. Production purchase switches must remain off until this
   is complete.
6. Review final native permissions, privacy/data collection, age rating,
   privacy policy, and store disclosures. Build and test on installed iOS and
   Android development builds, including consent declined, rewarded callbacks,
   ad cooldown/frequency, pending/cancelled purchase, restore, offline verifier,
   refund/revoke, and progress reset.

See [monetization-setup.md](../release/monetization-setup.md) for step-by-step
account configuration and exact local development-build commands. No paid
cloud build, commit, push, publication, or store submission was performed.

## Files changed in this checkpoint

- App configuration and platform setup: `app.json`, `app.config.js`.
- App integration: `app/_layout.tsx`, `app/results.tsx`, `app/privacy.tsx`,
  `app/plus.tsx`, `src/hooks/useMonetization.ts`,
  `src/hooks/usePuzzleGame.ts`, and `src/components/game/GameplayScreen.tsx`.
- Monetization services/adapters: `src/services/monetization/ads.ts`,
  `config.ts`, `consent.ts`, `entitlements.ts`, `hints.ts`, `purchases.ts`,
  `purchasePolicy.ts`, `session.ts`, `nativeAdSdk.ts`,
  `nativeAdSdk.native.ts`, `nativeStoreAdapter.ts`, and
  `nativeStoreAdapter.native.ts`.
- Tests: `tests/monetization.test.ts`, `tests/monetization-flow.test.ts`,
  `tests/purchase-service.test.ts`, `tests/branding.test.ts`, and
  `tests/settings-storage.test.ts`.
- Documentation: `docs/privacy-policy-draft.md`,
  `docs/release/monetization-setup.md`, and this handover.
- Validation plan: `.tsupgrader/runtime-validation/eval-plan.json` received a
  setup timeout correction; the standalone result is
  `.tsupgrader/runtime-validation/standalone-result.json`.

Git remains uncommitted. Existing staged, unstaged, and untracked work was
preserved; inspect `git status` before any later commit or release action.
