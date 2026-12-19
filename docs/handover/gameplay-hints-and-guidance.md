# Gameplay hints, guidance and file organization

## What changed

- Hints now show numbered tiles, high-contrast outlines and a written sequence.
  The hint stays visible while selecting tiles and clears when the target is
  completed, Clear is pressed or the puzzle restarts. A hint replaces the
  current selection; unavailable or exhausted hints show a message.
- A tap no longer submits on release as a drag does. The running-total control
  now visibly says Submit. Short instructions explain the target, moves,
  selecting tiles and daily/practice choices. A How to play link is available
  on Home and during a puzzle.
- Existing template components and their colors were moved from the root
  `components/` and `constants/` folders to `src/components/legacy/`; the
  template routes now import them there. No files were staged or committed.
  Expo Router screens remain in `app/`, application code in `src/`, assets in
  `assets/`, tests in `tests/` and documentation in `docs/`. Generated files
  and existing handovers were left in place.

## How to play

Choose Daily Challenge or Practice. Tap at least two neighboring tiles (up,
down, left or right) whose numbers add up to the target, then tap Submit.
Complete every target before the moves run out. Tap Hint and follow the
numbered tiles in order; each attempt starts with three free hints.

## Validation

- TypeScript, lint and web export passed; all 43 automated tests passed.
- In a browser practice puzzle, a hint displayed an ordered six-tile path,
  stayed visible through each tap, and led to a successful target when
  submitted. The no-hints message and the How to play page were also checked.
  The relocated template modal rendered successfully.
- Desktop browser mouse-dragging did not complete a path during a separate
  check. Tap-and-submit works in that check; drag behavior still needs
  investigation and native touch testing. No device testing was performed.
- Monetization remains disabled and incomplete as described in the existing
  Phase 8 handover. Existing saved data and scoring rules were not changed.
