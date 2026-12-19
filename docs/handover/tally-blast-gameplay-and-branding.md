# Tally Blast gameplay and branding checkpoint

## Identity and branding

The app is named Tally Blast, with tagline “Connect. Blast. Repeat.” and
premium name Tally Blast Plus. `app.json` retains the confirmed iOS bundle ID
`com.tallyblast.app` and version `1.0`. SKU `TALLYBLAST-IOS-001` is an App
Store Connect setting. The Android package, slug, URL scheme and proposed
premium product ID remain unchanged pending their separate confirmation.

Existing rebranding includes original icon and splash assets, glossy colorful
Blast tiles, purple-and-gold accents, selectable Blast and Classic styles,
independent Light/Dark/System settings, success and score feedback, board
settling, victory stars and confetti. Reduced-motion preferences are respected
by the existing effects. Refill is a whole-board settling effect rather than
per-tile physics; native rendering, performance and accessibility remain to
be verified. No new game mode was added.

## Drag root cause and fix

The previous board placed a PanResponder around independently pressable tiles:
the tile press and board responder competed for input, and movement used
`locationX/Y` from the event target rather than stable board-relative
coordinates. Desktop mouse dragging did not track the path or submit it.
The old path line was also underneath opaque tile backgrounds.

The board now uses a shared gesture tracker and platform-specific input
surfaces. Web pointer capture handles mouse and touch; native uses the
responder system and measures the board in window coordinates. Movement is
sampled between events so a fast straight drag can visit intermediate tiles,
while the shared path validation still rejects diagonal jumps and duplicates
and supports backtracking. A tap selects without submitting; a drag submits
on release. Cancellation restores the selection from before the drag without
using a move. A synchronous submission guard prevents repeated submission,
and restarting invalidates a pending success transition.

Hints retain their numbered markers and written sequence, now with gold
outlines and a visible connecting line. They remain visible while selecting
and clear on successful completion, Clear or restart. Three free hints per
attempt remain unchanged.

## Actual verification

- `npm run typecheck`: passed.
- `npm test`: **47 passed**, including interaction, cancellation,
  backtracking, duplicate rejection, hint display, scoring, branding and
  preference migration tests. Unit tests do not establish native behavior.
- `npm run lint`: passed.
- `npx expo install --check`: dependencies up to date.
- `npx expo-doctor`: **20/20** checks passed.
- `npx expo export --platform web`: passed.
- `git diff --check` and `git diff --cached --check`: passed; Git reported
  Windows line-ending warnings.
- Browser: mouse-dragged a hinted practice path and completed a target;
  tapped a second hinted path and double-clicked Submit, consuming only one
  move. Chrome DevTools touchscreen emulation completed a third target and a
  cancelled touch restored the previous selection without consuming a move.
  Keyboard Enter selected a tile, and the tutorial’s 4 → 3 → 5 drag worked.
  These browser checks are not native iOS/Android tests.
- Screenshots below were captured in a separate local Chrome profile at an
  actual 390 × 844 viewport. Results show a real completed test attempt with
  seven incorrect submissions, not fabricated statistics. The temporary
  browser profile and development server were stopped.

## Screenshots

- [Home](gameplay-checkpoint-home.png)
- [Gameplay and hint](gameplay-checkpoint-gameplay.png)
- [Results](gameplay-checkpoint-results.png)
- [Onboarding](gameplay-checkpoint-onboarding.png)
- [Settings](gameplay-checkpoint-settings.png)
- [Premium](gameplay-checkpoint-premium.png)

## Native and release blockers

No native build, simulator or physical-device testing was performed. Test
finger drags and cancellations on iOS and Android, including scroll
competition, safe-area offsets, fast paths, screen readers and orientation/
layout changes. Verify real-device animation performance and contrast.

Advertising, consent, store billing, secure verification, restoration and
entitlement handling remain incomplete and disabled. See the historical
[Phase 8 handover](phase-08-monetization.md); its old iOS identifier predates
the confirmed Tally Blast registration. Changing from the old Sumora iOS
bundle ID creates a separate app identity: old on-device data does not
automatically migrate. A tested migration is required before promising an
upgrade path. Legacy storage keys and deterministic daily seeds in this
codebase were not changed.

## Files and Git

This checkpoint changed `src/components/game/PuzzleBoard.tsx`,
`GameplayScreen.tsx`,
`GestureSurface.tsx`, `GestureSurface.web.tsx`, `boardGesture.ts`,
`src/game/validation.ts`, `src/game/hintDisplay.ts`,
`src/hooks/usePuzzleGame.ts`, `app/onboarding.tsx`, `app/how-to-play.tsx`,
`tests/board-gesture.test.ts`, this handover and the six screenshots.
Existing routes, storage, assets and earlier reports remain in their current
folders.

Branch: `phase-07-settings-hardening`. The worktree contains extensive
pre-existing staged, unstaged and untracked work, including files with both
staged and unstaged changes; it was preserved. No commit, push, publication
or store submission was performed.
