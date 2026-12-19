# Phase 8 monetization handover — incomplete

## Status

**Not production-ready. Phase 8 is not complete.** Ads and purchases remain
disabled. The native SDK packages and build configuration are present, but
the application does not yet invoke their ad, consent or billing APIs. No real
purchase, restore, entitlement verification, refund, revocation or ad has been
tested. Do not enable monetization or release it based on this report.

## Work in this checkpoint

- Installed `expo-iap` 6.7.4, `react-native-google-mobile-ads` 17.6.1 and the
  Expo SDK 58 development client. Added an EAS development-build profile.
- Configured Google's official **test application IDs**, not production
  account IDs, and delayed automatic app measurement initialization. The
  existing JavaScript monetization switches remain false; no ad units or
  store product identifiers are configured. Test app IDs are not ad unit IDs.
- Added `/premium`, retained `/plus`, linked Settings to the new route, removed
  the hard-coded price, and disabled purchase without store metadata. Browser
  restore explains that purchases are unsupported, and free navigation remains
  available.
- Replaced the inherited Android adaptive background and monochrome artwork
  with layers derived from the existing Sumora grid; corrected the foreground
  to be transparent outside the mark. iOS uses the existing branded main icon.
  Both platform identifiers remain `com.sumora.app`.
- Updated the in-app privacy notice. Added a draft policy for owner review.
- Added a test for test app IDs and delayed measurement, and extended reset
  coverage with a representative entitlement key. This does **not** implement
  an entitlement cache.

Files changed in this checkpoint: `package.json`, `package-lock.json`,
`app.json`, `eas.json`, `app/plus.tsx`, `app/premium.tsx`, `app/settings.tsx`,
`app/privacy.tsx`, `src/services/monetization/config.ts`,
`assets/images/android-icon-background.png`,
`assets/images/android-icon-foreground.png`,
`assets/images/android-icon-monochrome.png`, `tests/monetization.test.ts`,
`tests/settings-storage.test.ts`, this handover and the privacy draft.
Other staged, unstaged and untracked work predated this checkpoint.

## Architecture and remaining implementation

The existing `ads.ts`, `consent.ts`, `purchases.ts`, `entitlements.ts` and
`useMonetization.ts` are disabled placeholders. `policy.ts` is a pure
frequency predicate, not an actual persistent interstitial scheduler.
There is no first-session counter or results-navigation integration.
`hints.ts` and the existing gameplay button are partial: no native earned
callback is wired, and the in-memory duplicate tracking and captured attempt
state are insufficient for durable idempotency or rejecting all stale
callbacks. Do not turn on the ad flag until these are fixed and tested.

The purchase functions do not connect to a store or verify transactions.
No backend verification boundary, transaction acknowledgment, durable
deduplication, restore, authenticated offline cache, refund handling or
revocation refresh exists. No mock success is provided by the current
placeholder, but production mock-rejection behavior has not been implemented
or tested. A future adapter should isolate native store operations from a
trusted verifier and entitlement store. The verifier must validate purchases
with Apple or Google, bind them to the intended product and user, handle
duplicate transactions and revocations, and issue integrity-protected,
time-bounded offline entitlement evidence. Finish transactions only after
successful verification and durable entitlement recording, accounting for
Google's acknowledgment deadline and transient failures. Do not treat an
editable local boolean as proof.

Store billing invokes OS authorization and any platform-configured biometric
confirmation; the app must not collect payment credentials. Alternative
providers can later implement the same provider interface and verifier
contract, subject to current distribution and regional rules. Do not add
wallet buttons or SDKs until a permitted, functional provider is approved.
Self-hosted verification incurs infrastructure and operational costs;
third-party verification services may have fees. No external paid service was
chosen or configured.

Consent management and Settings privacy options are also not implemented.
Before requesting or initializing ads, integrate Google UMP, check the actual
`canRequestAds` state and expose privacy options when required. An obtained
form status alone does not mean personalized advertising consent. Keep
gameplay independent of consent and ad failures.

## Privacy and platform setup

The installed ad module's Android manifest declares Internet, wake-lock and
network-state permissions; transitive Google dependencies may add others,
including advertising ID permissions. The IAP module declares Play Billing.
The installed ad wrapper's iOS privacy manifest declares UserDefaults access
with reason CA92.1. The final merged manifests, transitive SDKs, network
traffic, data collection and store privacy disclosures have **not** been
audited on native builds. Delayed measurement is not a guarantee of zero data
collection. The owner must determine audience classification, applicable
consent and tracking policies, privacy policy/contact details, and review the
final App Store and Play Data Safety declarations with appropriate counsel.

## Owner actions and release blockers

1. Establish AdMob accounts/apps and ad units; configure Privacy & messaging,
   audience treatment and policies. Replace the sample application IDs and
   configure real unit IDs only for an approved release. Use official test
   units and test devices during development.
2. Set up `com.sumora.app` in App Store Connect and Google Play Console;
   create matching one-time, non-consumable Sumora Plus products, configure
   pricing and availability, contracts, banking, sandbox testers and test
   tracks. Supply actual product IDs; use store-localized price metadata.
3. Choose and fund an approved trusted verification approach; securely
   configure server-side Apple/Google credentials outside the client. Implement
   the missing transaction lifecycle and verifier before accepting payments.
4. Implement consent, actual native adapters and the missing reward and
   interstitial scheduling with race-safe, persisted attempt IDs. Add the
   requested edge-case tests, then test on physical iOS and Android devices.
5. Review native privacy manifests, merged Android permissions, SDK collection,
   policy wording, refund/revocation behavior, offline cache expiry, and store
   disclosures. Complete native QA before enabling production flags.

For development, install EAS CLI according to Expo documentation, configure
your own EAS project and signing credentials, then run `eas build --platform
android --profile development` or the corresponding `ios` command. Install the
resulting build on a device and use store sandbox accounts. Expo Go and web
cannot execute these native integrations. No build was submitted or created.

Official references: https://www.openiap.dev/docs/setup/expo ;
https://docs.page/invertase/react-native-google-mobile-ads/installation/expo ;
https://react-native-google-mobile-ads.dev/european-user-consent .

## Validation and evidence

- `npm run typecheck`: passed.
- `npm test`: 39 passed, 0 failed. These are unit/storage mocks, not native
  billing, consent or ad verification. Many requested monetization scenarios
  are not implemented or covered.
- `npm run lint`: passed.
- `npx expo install --check`: dependencies up to date.
- `npx expo-doctor`: 20/20 checks passed.
- `npx expo export --platform web`: passed.
- Browser smoke: `/premium` rendered; purchase disabled; restore reported
  unsupported on web; Settings' Sumora Plus entry navigated to `/premium`.
  An actual browser screenshot was displayed during the session, but no
  screenshot file was saved. The temporary server was stopped.
- Native build/device testing: not performed. No claim of production billing,
  consent, ad behavior, refunds or biometric authorization.
- `npm audit --omit=dev`: 6 moderate findings (including transitive Expo and
  SVG dependencies); review separately without forcing incompatible upgrades.

Git branch at inspection: `phase-07-settings-hardening`. Numerous Phase 6
changes remain staged and Phase 7–10 changes remain unstaged or untracked,
including files with both staged and unstaged changes. No commit, push, stash
or reset was performed. Both staged and unstaged whitespace checks passed
with line-ending warnings.
