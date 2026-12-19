# Phase 9-10: Onboarding and application branding

## Status

Completed locally on `phase-07-settings-hardening`. No commit, push or publish operation was performed. Existing staged Phase 6 work and unstaged Phase 7 and later changes were preserved.

## Delivered

### Interactive onboarding

- Added a versioned `sumora.onboarding.v1` first-launch flow with a tutorial schema, persisted completion and replay support.
- Existing users with established analytics, statistics, results, daily-ledger, practice or saved-game progress are migrated automatically and do not enter onboarding.
- Settings and How to play both provide Replay tutorial.
- The tutorial has four steps:
  1. Welcome and the original Sumora grid illustration.
  2. The 4 × 4 board with target 12 and the guided 4 → 3 → 5 path.
  3. Moves, objectives, incorrect-submission and cancelled-gesture examples.
  4. Daily challenges, practice, streaks and achievements.
- The tutorial uses the real `PuzzleBoard` gesture and tap interaction, running sum, accessible tile states and an isolated board state.
- Tutorial interactions do not create attempts, scores, achievements, streaks or statistics.
- Skip and Replay actions remain available. Completion is independent of progress reset.
- Existing light/dark themes, Inter typography, safe-area insets, dynamic text and effective reduced-motion behavior are reused.

### Application branding

- Replaced the app icon, splash icon, Android foreground icon and favicon with an original Sumora connected-grid mark.
- The primary icon is 1024 × 1024 PNG with a `#0B1120` midnight background and `#34D399` mint mark.
- Updated Android adaptive-icon background to `#0B1120`.
- Updated the splash-screen background to `#0B1120`.
- Added iOS `com.sumora.app` and Android `com.sumora.app` application identifiers.
- Added a repository onboarding screenshot at the 390 × 844 reference viewport.

## Files modified or created

Created:

- `app/onboarding.tsx`
- `src/storage/onboarding.ts`
- `tests/onboarding-storage.test.ts`
- `docs/handover/phase-09-onboarding-welcome.png`
- `docs/handover/phase-09-10-onboarding-branding.md`

Modified:

- `app.json`
- `app/settings.tsx`
- `app/how-to-play.tsx`
- `assets/images/icon.png`
- `assets/images/splash-icon.png`
- `assets/images/android-icon-foreground.png`
- `assets/images/favicon.png`

Partial monetization work already present in the workspace was inspected and preserved. It remains disabled for production and does not use live SDK integrations or fabricated identifiers.

## Validation

| Check | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm test` | Passed: 38 tests, 0 failures |
| `npm run lint` | Passed |
| `npx expo install --check` | Passed: Expo dependencies are up to date |
| `npx expo-doctor` | Passed: 20/20 checks |
| `npx expo export --platform web` | Passed; onboarding and application routes bundled |
| Web onboarding smoke | Passed at 390 × 844; welcome content and Skip/Let's begin controls rendered |
| Git diff checks | Passed for staged and unstaged diffs |

## Dependency correction

The previously reported patch mismatches are resolved:

- Expo `~58.1.4`
- Expo Router `~58.1.1`
- React Native Worklets `0.13.3`

## Screenshots

- [Onboarding welcome at 390 × 844](./phase-09-onboarding-welcome.png)

## Known limitations

- Native iPhone and Android testing was not performed. This checkpoint cannot replace physical-device verification of safe areas, audio, haptics, text scaling, app-kill behavior and native splash/icon rendering.
- The Android monochrome icon and iOS icon are inherited existing assets unless regenerated from the monochrome brand mark. The 1024 × 1024 primary icon, adaptive foreground and splash assets now use the Sumora mark.
- The existing partial monetization architecture remains intentionally disabled. Advertising, in-app-purchase SDK integration, live account IDs and store product identifiers were not added.
- The browser smoke showed the expected React Native Web native-driver fallback warning for animated UI; no application failure was observed.
