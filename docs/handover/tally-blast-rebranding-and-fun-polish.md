# Tally Blast rebranding and fun polish

## Delivered

- Tally Blast name, tagline and Tally Blast Plus copy are centralized in
  `src/theme/config.ts`. App display name and shared-result text are updated.
- Added the OFL-licensed Fredoka display font alongside Inter. Home has a
  purple Daily card, blue Practice card and real progress statistics. No
  Adventure button or invented scores are shown.
- Added independent Blast/Classic visual style and Light/Dark/System
  appearance controls. New installs default to Blast; existing v1 preference
  records without a visual style use Classic without losing other choices.
- Refreshed the board with colorful, high-contrast numbered tiles, highlights,
  gold selection outlines and path. Corrected board geometry and hit testing
  so 4×4, 5×5 and 6×6 grids fit the available space.
- Added brief selection, success, particle, refill and score animations;
  results use the new headings and staggered stars. Animations do not drive game
  state and honor effective reduced motion. Refill is a lightweight whole-board
  settling effect, not independent per-tile physics.
- Refreshed the tutorial while retaining its isolated 4 → 3 → 5 exercise.
  Home now checks first-launch tutorial status; established gameplay progress
  and existing tutorial completion records remain recognized.
- Replaced app, splash, favicon and Android adaptive artwork with original
  Tally Blast art. The iOS-specific icon uses the same primary asset.

## Apple registration and compatibility

Per owner confirmation, iOS bundle ID is `com.tallyblast.app`, display name is
Tally Blast, and release version is `1.0`. App Store Connect SKU
`TALLYBLAST-IOS-001` and primary language English (U.S.) are store-console
settings, not embedded credentials. The requested Android identifier
`com.tallyblast.app`, Expo slug `tally-blast`, URL scheme `tallyblast`, store
title and `tallyblast_plus_lifetime` product ID remain proposals until their
external associations or store products are confirmed. The existing Android
package, Expo slug and URL scheme are unchanged.

**Important:** changing an iOS bundle ID creates a separate app identity.
Existing `com.sumora.app` iOS installations do not automatically share their
private local storage, purchases, keychain access or upgrade path with
`com.tallyblast.app`. The code retains the old storage keys, but transferring
an installed player's data to the new app requires a separately designed and
tested migration mechanism and any necessary Apple configuration. Do not
promise seamless upgrades until that migration is implemented. Android's
unchanged package can continue using its existing local storage.

Within the same application identity, existing `sumora.*` keys, saved games,
preferences, analytics, journals, onboarding records and deterministic
`sumora-daily-*` seeds are unchanged. No storage clear was used.

## Monetization and future scope

The existing Phase 8 monetization architecture is preserved **as incomplete**:
native SDK packages are installed, but actual ads, consent, billing,
verification, restoration and entitlement handling are not implemented or
native-tested. Advertising and purchases remain disabled; no price is shown as
authoritative without store metadata. The proposed product ID is not enabled.
See [Phase 8 handover](phase-08-monetization.md) for the existing blockers.
That historical handover predates the confirmed iOS rename and refers to
`com.sumora.app`; use the confirmed `com.tallyblast.app` for the new iOS app.

Adventure mode was evaluated and deferred: 30 levels, persistence, independent
statistics, unlocking and recovery require a separate checkpoint. A future
implementation should reuse the existing puzzle engine, stable level seeds and
scoring, use a separate versioned progress key, and test replay and unlock
recovery without touching the daily ledger. Unlockable themes, alternative
puzzle types and multiplayer are also future work.

## Validation and screenshots

Actual checks:

- `npm run typecheck`: passed.
- `npm test`: 42 tests passed, including branding, visual-style migration,
  board geometry, existing gameplay and deterministic daily seed tests.
- `npm run lint`: passed.
- `npx expo install --check`: dependencies up to date.
- `npx expo-doctor`: 20/20 checks passed.
- `npx expo export --platform web`: passed.
- `git diff --check` and `git diff --cached --check`: passed with existing
  Windows line-ending warnings.
- Browser: isolated Chrome at an actual 390 × 844 CSS viewport. Verified a
  fresh-install onboarding prompt, skipped it, exercised 5×5 gameplay through
  a real seven-move loss and reopened results, switched Blast/Classic, and
  opened premium. The tutorial 4 → 3 → 5 path was also checked in the browser.
  Temporary server and browser were stopped.

Screenshots:

- [Home](tally-blast-home.png)
- [Gameplay](tally-blast-gameplay.png)
- [Results (actual loss)](tally-blast-results.png)
- [Onboarding](tally-blast-onboarding.png)
- [Premium](tally-blast-premium.png)
- [Settings](tally-blast-settings.png)
- [Classic](tally-blast-classic.png)

No physical-device tests, native build, App Store submission or publication
were performed. Screen-reader behavior, gesture hit areas on small devices,
animation frame rate, icons on actual launchers and accessibility contrast
across all device configurations still require native QA.
The development server intermittently returned an SSR module error during
direct route navigation; restarting it and using client navigation allowed the
smoke checks. Production web export succeeded, but this development issue has
not been diagnosed. An earlier production-dependency audit reported six
moderate findings; they were not remediated or re-audited in this checkpoint.
The animations use short, bounded effects and suppress motion when requested;
their performance on lower-end devices has not been measured.

## Files changed in this checkpoint

Application/config: `app.json`, `package.json`, `package-lock.json`,
`app/_layout.tsx`, `app/(tabs)/index.tsx`, `app/about.tsx`, `app/onboarding.tsx`,
`app/plus.tsx`, `app/privacy.tsx`, `app/settings.tsx`.

Implementation: `src/theme/config.ts`, `src/theme/colors.ts`,
`src/theme/ThemeProvider.tsx`, `src/storage/preferences.ts`,
`src/game/results.ts`, `src/components/home/AppHeader.tsx`,
`src/components/home/DailyChallengeCard.tsx`, `src/components/home/PracticeCard.tsx`,
`src/components/game/GameplayScreen.tsx`, `src/components/game/PuzzleBoard.tsx`,
`src/components/game/boardLayout.ts`, `src/components/results/ResultsScreen.tsx`.

Assets and tests: `assets/images/icon.png`, `splash-icon.png`, `favicon.png`,
`android-icon-foreground.png`, `android-icon-background.png`,
`android-icon-monochrome.png`, `tests/branding.test.ts`,
`tests/board-layout.test.ts`, `tests/results.test.ts`,
`tests/settings-storage.test.ts`, the screenshot files above,
`docs/privacy-policy-draft.md` and this handover.

Git branch: `phase-07-settings-hardening`. The working tree includes existing
staged, unstaged and untracked work, including files with both staged and
unstaged changes. All were retained. No commit, push, publish or store
submission was made.
