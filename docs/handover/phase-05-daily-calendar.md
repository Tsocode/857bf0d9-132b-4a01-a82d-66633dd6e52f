# Phase 5: Daily challenge calendar handover

## Status

Implemented, but **not signed off**. Automated checks and focused mocked-storage
tests pass. Browser smoke checks now pass after fixing missing server-rendered
hydration scripts. Native-device testing and full visual review remain
outstanding.

## Implementation and files

- `app/(tabs)/daily.tsx`, `src/components/daily/DailyDashboard.tsx`: Daily tab,
  streak and calendar cards, selected-date details, progress, achievement and
  information modal. The existing tab bar remains on this screen.
- `app/daily-game.tsx`, `app/(tabs)/index.tsx`, `app/results.tsx`,
  `src/components/game/GameplayScreen.tsx`, `src/hooks/usePuzzleGame.ts`:
  date-specific game navigation, gameplay, result handling and loading.
- `src/game/calendar.ts`, `src/game/daily.ts`: date, ledger, streak, progress
  and achievement calculations.
- `src/storage/dailyLedger.ts`, `src/storage/gameState.ts`,
  `src/storage/statistics.ts`, `src/storage/results.ts`: storage, migration,
  queued writes and completion reconciliation.
- `src/theme/colors.ts`: shared dark and light tokens.
- `tests/daily.test.ts`: calendar and pure daily-logic tests.
- `tests/daily-storage.test.ts`: mocked migration, interrupted-write recovery,
  replay and history-cap checks.
- `app/+html.tsx`: includes the SDK 58 server document assets needed for web
  hydration.

## Design and behavior

The layout uses 24dp horizontal padding, a 520dp maximum content width,
16dp card gaps, safe-area insets, scrolling, Inter text, and 44dp header
controls. Heading is 28/34sp; cards use 22dp radius and 16dp padding.
Dark theme uses background `#0B1120`, surface `#151F31`, elevated surface
`#182235`, border `#29364B`, text `#F8FAFC` / `#94A3B8`, accent
`#34D399`, completed surface `#153C36`, completed text `#6EE7B7`, and
streak accent `#FBBF24`. The light palette is centralized in `colors.ts`.

The calendar starts on Monday, shows only dates in the chosen month and
adapts to four, five or six weeks. Selecting a date updates details; a
separate button starts gameplay. Next-month navigation stops at the current
month. Future dates have an informational state and are rejected by the
game route. Dates before `EARLIEST_DAILY_DATE` are unavailable; its current
`2026-01-01` value is **provisional** and must be replaced with the actual
release or availability date.

Date parsing rejects impossible dates and uses local calendar dates rather
than UTC slicing. All daily puzzles use the existing Medium configuration.
The source preserves the deterministic seed:

```ts
return hashSeed(`sumora-daily-${value}`);
```

The dashboard reloads on focus, app activation and a one-minute timer.
Current date is refreshed, but an already-selected date is not automatically
reselected at midnight.

## Ledger, streaks and achievements

`sumora.dailyLedger.v1` is an object keyed by puzzle date. Each entry has
`date`, `puzzleId`, nullable `firstCompletedAt`, `bestScore`, `bestStars`,
`bestAccuracy`, `completedOnDate`, and `schemaVersion: 1`. Replays update
best metrics without adding a second date. The result history remains capped
at 50 attempts; the separate ledger is not.

On first use, migration combines legacy `daily:YYYY-MM-DD` statistics keys
and retained result snapshots. Missing historical metrics remain null rather
than being fabricated. A legacy completion key alone does not establish that
the puzzle was completed on its date, so legacy dashboard streaks and
achievement calculations can undercount historical streaks. Existing
statistics are not reset to compensate.

Qualifying consecutive on-date wins determine current and longest streaks;
current is zero when the last qualifying date is older than yesterday.
Historical backfills, failed games and practice do not increase the streak.
First Step is awarded for the first daily completion; Momentum, On a Roll,
Unstoppable and Daily Master require runs of 3, 7, 14 and 30 on-date wins.
Perfect Month requires on-date completion of every day of a fully available
month. Achievement IDs and unlock timestamps are stored in
`sumora.dailyAchievements.v1`.

The app is offline and trusts the device's local clock. It cannot reliably
detect clock manipulation or establish trusted completion dates.

## Recovery and limitations

`sumora.dailyPending.v1` journals a winning result before ledger,
achievements, statistics and result history are updated. Pending work is
replayed on dashboard load and before accepting another daily completion;
operations use completion keys and attempt IDs to avoid duplicate credit.
Saved terminal games can be reopened for recovery, and new terminal games
persist their completion timestamp. JSON corruption in
several storage records is surfaced instead of resetting those records.
This is not an atomic transaction: a crash before the pending record is
written, a failed game-state write, or malformed but syntactically valid
records can still leave uncertainty. The ledger, achievement and pending
record readers validate their expected shapes before writing. A legacy terminal game without a saved
completion timestamp uses the recovery time. Mocked tests exercise selected
interrupted writes, but not every possible storage-failure point.

The reduced-motion-aware animations use a 280ms screen entrance, 140ms
selection color / 160ms scale, 100ms / 160ms month fade, 500ms milestone
flame, 450ms progress fill, and 90ms / 150ms play-button press. A milestone
animates when a newly unlocked streak achievement is observed while the
dashboard remains mounted; it does not loop. Selection haptics honor the
saved preference. Timing and visual behavior still need native-device review.
Accessibility, dynamic-type fit, contrast, midnight refresh, replay flows and
recovery also need device validation.

## Validation performed

| Command | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm test` | Passed: 20 tests; Node's module-mocking API is experimental |
| `npx expo lint` | Passed |
| `npx --no-install expo-doctor` | Passed: 20/20 checks |
| `npx expo export --platform web` | Passed |

Tests cover Monday alignment, calendar sizes, date bounds, leap/year
boundaries, deterministic seeds, pure replay and backfill behavior, streaks,
monthly totals and achievement logic, plus existing game and results tests.
Mocked storage tests additionally cover migration, interrupted statistics
writes, pending-result reconciliation, duplicate completion and retention of
62 ledger dates while result history remains capped at 50. They do not
establish native storage behavior. A DST boundary is tested as calendar
arithmetic, not across multiple configured system time zones.

Browser smoke checks verified dashboard rendering, selecting a previous date
without navigation, launching its puzzle with no tab bar, the information
modal, previous-month navigation, and rejection of future and invalid routes.
The initial blank page was caused by a custom HTML template omitting server
document asset nodes. No actual dark- or light-mode screenshots are available.

## Physical iPhone test checklist

1. Run the existing Expo project on an iPhone; inspect both themes and large
   accessibility text, VoiceOver order, safe areas and bottom navigation.
2. Select past, today and future dates, navigate across year boundaries, and
   confirm future or unavailable routes cannot start a puzzle.
3. Complete today's puzzle, replay it, backfill a missed puzzle, and verify
   ledger, statistics, streak, achievement and progress values after restart.
4. Interrupt a completion at each storage-write stage in a test build, then
   reopen the dashboard and verify recovery without lost or duplicated credit.
5. Test midnight/background refresh and date changes using a test device;
   remember that offline device-clock tampering cannot be authenticated.
