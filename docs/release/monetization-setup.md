# Tally Blast monetization setup

This guide is for the app owner and release operator. It does not enable or
submit production ads or purchases. No private credentials belong in the app,
repository, `.env` files committed to Git, or `EXPO_PUBLIC_*` variables.

## Current safeguards

- Google Mobile Ads uses official Google **test application IDs** in the checked-in
  Expo configuration. Development builds use the official rewarded/interstitial
  test unit IDs. Web and Expo Go do not attempt native ad or store calls.
- Production ads require four real AdMob unit IDs, two real AdMob app IDs, and
  the explicit `EXPO_PUBLIC_ADS_PRODUCTION=true` build setting. The dynamic Expo
  config rejects test app IDs when production ads are requested.
- Purchases require `EXPO_PUBLIC_PURCHASES_PRODUCTION=true` and HTTPS URLs for
  both trusted verification endpoints. Without them, the store purchase button
  remains disabled and no mock transaction can grant Tally Blast Plus.
- The displayed price always comes from the store's localized product metadata.
  `$2.99` is a proposed US price, not a value the app displays or enforces.
- `app.json` has no `extra.eas.projectId` or EAS owner association. The existing
  Android package remains `com.sumora.app` until Play Console registration and
  the effect of a package migration on existing installs are confirmed. iOS
  remains the confirmed `com.tallyblast.app`.
- Native IDs and actual billing, consent forms, privacy manifests, permissions,
  and ad delivery have not been verified on physical iOS or Android devices.

## 1. Create AdMob apps and ad units

1. Sign in to the owner's Google AdMob account and create an app entry for iOS
   using `com.tallyblast.app`.
2. Confirm the Android application ID in Play Console before creating the AdMob
   Android app entry. It currently remains `com.sumora.app`; do not register or
   change it to `com.tallyblast.app` until the owner confirms the Play listing
   and plans any app-data migration.
3. In each AdMob app, create one **Rewarded** unit and one **Interstitial** unit.
   Do not create banner or app-open units for this release.
4. Configure Google UMP consent messages in AdMob Privacy & messaging for each
   relevant region. Publish and test the messages before requesting ads. Decide
   audience treatment and child/under-age handling before creating the messages;
   this classification requires owner approval.
5. Keep using Google's official test IDs for development. Register test devices
   if required by the current AdMob testing guidance. Never click live ads.

Set the following public build-time values in the EAS environment or other
protected build configuration (the IDs are public identifiers, not credentials):

```text
EXPO_PUBLIC_ADS_PRODUCTION=true
EXPO_PUBLIC_ADMOB_IOS_APP_ID=<real iOS AdMob app ID>
EXPO_PUBLIC_ADMOB_ANDROID_APP_ID=<real Android AdMob app ID>
EXPO_PUBLIC_ADMOB_REWARDED_IOS=<real iOS rewarded unit ID>
EXPO_PUBLIC_ADMOB_INTERSTITIAL_IOS=<real iOS interstitial unit ID>
EXPO_PUBLIC_ADMOB_REWARDED_ANDROID=<real Android rewarded unit ID>
EXPO_PUBLIC_ADMOB_INTERSTITIAL_ANDROID=<real Android interstitial unit ID>
```

Changing AdMob app IDs changes the native app configuration. Generate a fresh
native development/release build after changing them; an OTA update cannot
replace native SDK configuration.

## 2. Configure Apple in-app purchase

1. In App Store Connect, accept the Paid Applications Agreement and complete the
   account's banking and tax forms.
2. Confirm the app record is `Tally Blast`, bundle ID `com.tallyblast.app`, SKU
   `TALLYBLAST-IOS-001`, version `1.0`.
3. Create `tallyblast_plus_lifetime` as a **non-consumable** in-app purchase.
   Configure availability, review metadata, and the proposed US price in
   App Store Connect. Do not configure a subscription.
4. Set up Sandbox testers and test the product on an installed development
   build signed for the appropriate App Store Connect application.
5. The client obtains the localized `displayPrice` from StoreKit through
   `expo-iap`. It never uses the proposed price as a fallback.

## 3. Configure Google Play billing

1. Confirm whether the existing `com.sumora.app` Play listing is registered.
   If it is, retain that package for this release unless the owner explicitly
   approves a migration; Android package changes create a distinct application
   and do not automatically carry private local app data.
2. In Play Console, create the matching one-time, non-consumable in-app product
   `tallyblast_plus_lifetime` for the confirmed application package.
3. Configure country availability and localized pricing. Complete the required
   Play payments profile and test-track setup.
4. Add licensed test accounts to an internal test track and verify purchase,
   pending/approval, restore, refund, and revoke cases using an installed
   development build.

## 4. Deploy the trusted verification service

The app intentionally does not contain Apple private keys, Google service
account keys, or a paid verification-provider key. An owner-approved,
self-hosted HTTPS service is supported; no paid verification vendor is
required by this code.

The service must:

- Validate Apple signed transaction/receipt data with Apple's App Store Server
  APIs and validate Play purchase tokens with the Google Play Developer API.
- Check the exact bundle/package, store, product ID, transaction state, and
  non-consumable purchase status; reject test/mock payloads in production.
- Make transaction processing idempotent and avoid granting access for
  pending, refunded, revoked, mismatched, or unverifiable transactions.
- Keep all store API credentials server-side. Do not log purchase tokens,
  signed transactions, or entitlement tokens.
- Return `verified: true`, `active`, the matching `productId` and
  `transactionId`, a server-issued `evidenceToken`, and `expiresAt` as a future
  Unix timestamp in milliseconds. Responses must be sent only over HTTPS.
- Provide both endpoints configured below. `verify` checks the store transaction
  and stores its result durably before responding. `refresh` rechecks the
  server-issued evidence and current entitlement status. The app persists only
  this expiring evidence, not raw store tokens; it revalidates online and grants
  no entitlement from an editable local boolean or offline cache.
- Receive Apple's App Store Server Notifications and Google Play Real-time
  Developer Notifications (or an equivalent server-side reconciliation) so
  refunds/revocations promptly update the entitlement record. The app also
  refreshes saved evidence when it starts/returns to the foreground.
- Apply suitable abuse protections (for example app/device attestation and
  rate limits) before returning reusable evidence. The client does not provide
  a user account identity.

Configure these public endpoint/product values only after the backend has been
deployed and tested:

```text
EXPO_PUBLIC_PURCHASES_PRODUCTION=true
EXPO_PUBLIC_TALLYBLAST_PLUS_PRODUCT_ID=tallyblast_plus_lifetime
EXPO_PUBLIC_IAP_VERIFICATION_URL=https://<your-domain>/v1/purchases/verify
EXPO_PUBLIC_IAP_ENTITLEMENT_URL=https://<your-domain>/v1/purchases/refresh
```

The product ID is already defaulted to `tallyblast_plus_lifetime`. The endpoint
URLs are not secrets. Never put signing keys, Apple API private keys, Google
service-account JSON, or payment credentials in public variables or source.
With production purchase mode off, all native purchase requests are disabled.

## 5. Consent, audience and privacy review

1. Owner must decide whether the game is directed to children, mixed audiences,
   or general audiences and document the reasoning with the appropriate
   privacy/legal reviewer. This repository cannot infer the target audience.
2. Configure the corresponding AdMob/UMP treatment, consent and privacy-choice
   messages for each target region.
3. Confirm that UMP reports `canRequestAds` before the SDK initializes or an ad
   request is made. Privacy options are exposed in the in-app Privacy screen   cd "857bf0d9-132b-4a01-a82d-66633dd6e52f"
   git status
   when UMP reports they are required. Declining consent never prevents play.
4. Inspect the final merged Android permissions, iOS privacy manifests,
   transitive SDK inventory, network traffic, and actual data flows from native
   builds. Ad SDK collection can include device/network identifiers, diagnostics,
   and ad interactions depending on platform, consent, and configured services.
5. Update App Store privacy labels, Google Play Data safety, age rating, and the
   privacy policy from the actual release build and account configuration. The
   current policy remains a draft pending owner identity/contact details,
   audience, retention and jurisdiction review.
6. Confirm that no raw payment card information is collected by Tally Blast;
   native stores handle payment authorization. Purchase tokens sent to the
   configured verification service remain sensitive and must be protected.

## 6. Native development builds and test matrix

Run the following only after local Android/iOS tooling and signing are set up.
No cloud build has been started by this task. EAS cloud builds may incur charges
and require an EAS project association; the repository currently has no EAS
project ID. The owner must create/confirm the EAS project and credentials first.

```powershell
npm ci
npx expo install --check
npx expo prebuild
npx expo run:android
```

For iOS, use macOS with Xcode:

```sh
npm ci
npx expo install --check
npx expo prebuild
npx expo run:ios
```

If EAS development builds are chosen after the owner confirms project
association and cloud-build approval:

```sh
npx eas-cli build --profile development --platform android
npx eas-cli build --profile development --platform ios
```

Test on real installed development builds: UMP required/not-required/declined
flows and privacy options; test rewarded-ad earned/not-earned/closed/error
flows and the two-hint cap; interstitial every-fourth scheduling, first-session
suppression and 180-second cooldown; no ad during gameplay/onboarding or for
Plus users; offline/ad-unavailable fallback; store localized pricing, pending,
cancel, verification failure, duplicate callback, restore, refund/revoke, and
progress-reset entitlement preservation. Expo Go and web must remain playable
but do not validate native monetization.

## Provider extensions

In-app digital content continues to use Apple/Google native store billing.
Any future eligible providers must implement an approved provider/verifier
adapter and follow distribution and regional requirements. Apple Pay, Google
Pay, PayPal and Huawei AppGallery are not implemented or enabled, and no
unused payment SDKs were added.
