# Pre-monetization QA checklist

Run on physical iOS and Android devices using a disposable test install. Record device model, OS version, app build, test date and result for each run. **No physical-device checks have been performed for this phase; all items below are Not tested until a tester records otherwise.**

## Phase 1 — Core app flow

- [ ] **Not tested** — Cold launch reaches the home screen without a blank screen or theme flash.
- [ ] **Not tested** — Primary navigation opens and returns from each main app area.
- [ ] **Not tested** — Back navigation, safe areas, orientation behavior and system status bar remain usable.

## Phase 2 — Practice and gameplay

- [ ] **Not tested** — Start Easy, Medium and Hard practice puzzles; verify board size, targets, moves and difficulty label.
- [ ] **Not tested** — Select only adjacent tiles, backtrack, clear, submit correct/incorrect sums and use hints.
- [ ] **Not tested** — Victory, failure, score, remaining moves, accuracy and stars match the completed game.
- [ ] **Not tested** — Restart confirmation appears when enabled; restart happens immediately when disabled.
- [ ] **Not tested** — Selection total hides/shows according to its setting without disabling path submission.

## Phase 3 — Daily challenge and calendar

- [ ] **Not tested** — Today's daily puzzle is deterministic and historical dates load the correct puzzle.
- [ ] **Not tested** — Calendar selection, month changes, today navigation, daily records and date availability behave correctly.
- [ ] **Not tested** — Complete, replay and fail daily puzzles; verify streaks and records are credited only as designed.
- [ ] **Not tested** — Cross local midnight while following today and while browsing a historical date.

## Phase 4 — Puzzle generation and reliability

- [ ] **Not tested** — Generated boards and objectives are playable at each difficulty on device.
- [ ] **Not tested** — Refill, gravity and next-objective recovery do not leave an unsolvable active target.
- [ ] **Not tested** — Repeated moves, rapid taps, app background/resume and process interruption do not duplicate or lose results.

## Phase 5 — Persistence and recovery

- [ ] **Not tested** — Unfinished practice resumes with the same board, score, target, hints and moves after app restart.
- [ ] **Not tested** — A terminal result interrupted before the results screen is recovered exactly once after relaunch.
- [ ] **Not tested** — Recovery failures are visible and do not silently overwrite corrupt records.
- [ ] **Not tested** — Progress reset is interruption-safe; verify only on a disposable install.

## Phase 6 — Statistics, history and achievements

- [ ] **Not tested** — Home and Stats totals match completed game outcomes; practice does not affect the daily streak.
- [ ] **Not tested** — All-time, 30-day and 7-day filters; charts; difficulty/mode breakdowns; and date boundaries are correct.
- [ ] **Not tested** — History filters and retained-result navigation show the corresponding result.
- [ ] **Not tested** — Achievement unlocks persist once, and each notification is visible or can be retried after leaving Results.
- [ ] **Not tested** — Empty history, partial legacy history and missing-result states remain understandable.

## Phase 7 — Settings and hardening

- [ ] **Not tested** — Light, Dark and System themes apply immediately and persist across relaunch.
- [ ] **Not tested** — Sound, haptics and reduced motion toggles persist; the OS reduce-motion setting is honored.
- [ ] **Not tested** — Sound cues are quiet, brief, respect silent mode, and stop when disabled; no microphone/background permission is requested.
- [ ] **Not tested** — Practice difficulty persists and is used for new practice puzzles.
- [ ] **Not tested** — How to play, Privacy and About routes open, scroll, and return correctly.
- [ ] **Not tested** — Reset settings restores preferences only and retains all progress.
- [ ] **Not tested** — Reset game progress has a clear destructive confirmation, preserves settings, and removes only Sumora progress.
- [ ] **Not tested** — Reset cancellation leaves all records unchanged; successful reset produces empty Stats/history and no stale game resume.
- [ ] **Not tested** — Screen reader labels, switch states, touch targets, text scaling, contrast, keyboard focus (web) and reduced-motion accessibility are acceptable.

## Cross-phase release checks

- [ ] **Not tested** — Install/update behavior preserves existing Phase 1–6 user data and migrates legacy preferences correctly.
- [ ] **Not tested** — Test on the minimum supported iOS and Android versions, at small and large screen sizes.
- [ ] **Not tested** — Verify no debug content, internal errors or unapproved purchase/monetization prompts are exposed.
- [ ] **Not tested** — Confirm the final daily availability date with the product owner; `2026-01-01` is still provisional.
- [ ] **Not tested** — Record accessibility, audio, haptic, app-kill recovery and reset results on actual devices before release.
