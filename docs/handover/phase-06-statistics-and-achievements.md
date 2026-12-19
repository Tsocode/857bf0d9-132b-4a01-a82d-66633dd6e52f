# Phase 6: Statistics and achievements handover

## Status

Implemented locally on `phase-06-statistics`. Automated checks and browser smoke checks passed as detailed below. Native iPhone behavior has not been tested. No Phase 6 commit or push was made.

## Implementation

- The Stats tab displays period summaries, the current calendar week, solved and accuracy charts, difficulty and mode breakdowns, achievement previews, and five recent results. The gallery and history screens are separate routes. History filters mode, difficulty and outcome and discloses its 50-result limit.
- Stats refreshes on focus, app resume and date change. Request sequencing prevents an older asynchronous refresh from replacing a newer one. Home uses the same analytics and daily ledger data.
- Twelve centralized achievement definitions share the existing daily achievement records. Newly earned records are persisted before queued result-screen notifications are presented.
- Daily calendar selection follows the new date at midnight only when the old current date was selected.
- Locked/unlocked details, chart labels, selected filters, result status and summary labels have accessibility text; reduced motion is honored by the new animations.

## Files

Created: `app/achievements.tsx`, `app/history.tsx`, `src/components/stats/Achievements.tsx`, `src/components/stats/StatisticsDashboard.tsx`, `src/game/analytics.ts`, `src/game/achievementDefinitions.ts`, `src/hooks/useStatisticsDashboard.ts`, `src/storage/analytics.ts`, `tests/analytics.test.ts`, and `tests/analytics-storage.test.ts`.

Modified: `app/(tabs)/index.tsx`, `app/(tabs)/stats.tsx`, `src/components/daily/DailyDashboard.tsx`, `src/components/results/ResultsScreen.tsx`, `src/game/calendar.ts`, `src/hooks/usePuzzleGame.ts`, `src/storage/dailyLedger.ts`, and `tests/daily.test.ts`.

## Design and interaction

The content is centered at a maximum width of 520dp with 24dp horizontal padding. The heading is 28sp/700. Summary cards use a two-column grid, 87dp minimum height and 17dp radius. Charts use 20dp cards, 16dp padding, 22dp bars and 85dp tracks; their labels expose dates and values. The achievement gallery uses three columns, or two above font scale 1.3, 112dp-minimum tiles and 48dp icon circles. Detail dialogs use 24dp padding/radius and an 88dp icon circle. Recent result rows have a 68dp minimum height and 14dp radius. Colors use existing dark/light theme tokens.

Dashboard entrance uses 280ms opacity/8dp translation; values use 350ms; period changes fade in over 160ms; chart heights use 450ms ease-out. Achievement presses use the existing 0.97 scale over 90ms and spring release rather than a fixed 150ms release. A newly unlocked notification uses a 220ms entrance, 180ms exit, and a 450ms 0.8/1.08/1 scale sequence; it stays for approximately three seconds. The scale animation is on the notification, not a gallery card. Reduced motion skips these movements. Notifications do not issue haptics.

## Metrics and data

- Attempts are distinct by stable attempt ID. Solved counts distinct winning puzzle keys, so a replay can add a win without adding a solved puzzle. Daily keys are `daily:YYYY-MM-DD`; practice keys use the seed.
- The all-time, last-30-day and last-7-day ranges use local completion dates, including today. Best score is the highest qualifying winning score. Win rate is wins divided by terminal attempts; accuracy is total successful submissions divided by total successful plus incorrect submissions. Undefined denominators display an em dash.
- Best streak uses consecutive on-date daily completions in the selected range. Weekly activity is Monday through Sunday and independent of the selected period. Its headline counts unique puzzles across the week; individual daily bars count unique puzzles per day, so a replay on different days can appear in more than one bar. Future days are empty. Longer performance ranges are grouped into at most seven consecutive date buckets; missing accuracy is not displayed as zero.
- Difficulty breakdowns use recorded attempts. The all-time daily mode solved and best-score values also incorporate the daily ledger; mode win counts use recorded attempts. Incomplete historical attempts are labeled on the dashboard.

### Persisted schema and recovery

`sumora.analytics.v1` stores `schemaVersion`, `trackingSince`, `partialHistory`, `legacyKeys`, `legacyUnknownSolved`, `legacyBestScore` and an `attempts` array. Each compact attempt stores ID, puzzle key, local completion date, mode, difficulty, outcome, score, successful/incorrect submissions, hints and stars. Existing `sumora.results.v1` stores up to 50 detailed snapshots; analytics records are separate and currently retained indefinitely.

`sumora.terminalPending.v1` holds the terminal result and previously known achievement IDs. A serialized writer first reconciles earlier work, writes the pending record, idempotently applies the analytics attempt, updates daily/practice records and the existing achievement store, enqueues newly unlocked IDs in `sumora.achievementNotifications.v1`, then removes the journal. Daily wins also use the existing daily pending journal. Recovery runs before analytics reads and new terminal writes. Corrupt analytics, pending records and notification queues raise errors instead of replacing their content. The terminal game state and its `finishedAt` are saved before result processing.

On first use, migration merges known legacy completion keys, daily ledger entries and retained result snapshots, preserves the old solved count and best score, and marks historical attempt metrics partial when legacy activity exists. It does not invent missing attempts, losses, submission counts, accuracy or historical achievement dates. Gameplay achievements can be reconstructed from retained snapshots using their real timestamps; existing daily achievements are preserved. Legacy unknown solved totals remain separate where puzzle identity is unavailable.

## Achievement definitions

| ID | Requirement |
| --- | --- |
| `first-step` | First daily completion |
| `momentum` | Three-day daily streak |
| `on-a-roll` | Seven-day daily streak |
| `unstoppable` | Fourteen-day daily streak |
| `daily-master` | Thirty-day daily streak |
| `perfect-month` | Every day of a fully available month completed on its date |
| `sharp-mind` | Win without incorrect submissions |
| `puzzle-pro` | Solve 25 unique puzzles |
| `century-club` | Solve 100 unique puzzles |
| `high-roller` | Win with at least 2,500 points |
| `hard-hitter` | Win a Hard puzzle |
| `independent` | Win without hints |

Failed attempts do not unlock gameplay achievements. The High Roller threshold was not changed: a solver-driven test of the actual Hard generator, refill and scoring logic with seed 1200 reaches 2,700 points.

For example, `src/game/analytics.ts` implements the weighted accuracy as:

```ts
const successful = attempts.reduce((sum, a) => sum + a.successful, 0);
const total = attempts.reduce((sum, a) => sum + a.successful + a.incorrect, 0);
const accuracy = total ? Math.round(successful * 100 / total) : null;
```

## Validation performed

| Command | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm test` | Passed: 27 tests |
| `npx expo lint` | Passed |
| `npx --no-install expo-doctor` | Passed: 20/20 checks |
| `npx expo export --platform web` | Passed |

Tests cover deduplication, replay counts, wins/losses, weighted accuracy, empty denominators, date ranges, weekly alignment, best score and streak filtering, achievement thresholds, existing-achievement preservation, migration, the 50-snapshot cap and more than 50 analytics attempts. Injected write failures cover analytics, legacy statistics, result snapshots, achievement records, daily ledger and notification queue; reconciliation was checked for duplicate processing. Daily tests also cover the midnight selection rule. Node reported experimental module-mocking and deprecation warnings; these did not fail the suite.

Browser smoke checks passed for web hydration, empty Stats, 7/30-day filters with test data, accuracy selection, gallery, locked achievement details, history filtering, opening a retained failure result, missing-result handling, and Daily and Practice routes. Temporary synthetic data was restored after the checks. The browser reported existing React Native Web warnings for `accessibilityElementsHidden` and native-driver animation fallback when opening results; no page exception was observed in the basic navigation smoke.

Actual browser screenshots, captured at 1024 x 768 with temporary synthetic analytics (not real user progress), show the running dashboard:

- [Dark theme](./phase-06-statistics-dark.png)
- [Light theme](./phase-06-statistics-light.png)

## Known limitations and release follow-up

1. **Release blocker:** `EARLIEST_DAILY_DATE` remains the provisional `2026-01-01`. The product owner must confirm the actual availability date before release; it was not changed in this phase.
2. Analytics grows with every terminal attempt. There is no compaction or bounded retention yet; storage size and long-term performance need a future design that preserves deduplication and accurate time ranges.
3. Old results beyond the 50 retained snapshots cannot reconstruct historical losses, accuracy or exact dates. Legacy daily keys without evidence of on-date completion can undercount historical best streaks. Partial labeling is intentional.
4. Old terminal states without `finishedAt` use recovery time. If an interruption occurs after a practice terminal state is saved but before the new journal is created, reopening the saved practice session is needed to resume processing; recovery is not automatic merely by opening Stats.
5. Notifications are dequeued before display; leaving the result screen at that instant can prevent a banner from being seen, although the earned achievement remains persisted.
6. Native accessibility, contrast, dynamic font sizing, haptics, animation timing, app-kill recovery and actual iPhone layouts remain unverified. Automated tests do not separately exercise every breakdown row or all twelve achievement boundaries.
7. Visual deviations from the brief include the spring press release and scaling the unlock notification rather than an achievement gallery tile. The charts are original React Native bar charts, not copied reference artwork.

## Physical iPhone test

1. Run `npm install` only if dependencies are missing, then `npx expo start` on the same network as an iPhone with a compatible Expo Go; scan the displayed QR code.
2. In both themes and with larger accessibility text, check Stats, all filters, chart values, achievement details, navigation, recent history and an expired/missing result. Enable Reduce Motion and verify transitions remain usable.
3. Complete and fail practice and daily games, replay an already solved puzzle, and verify unique solved counts, attempts, scores, daily streaks and queued unlock banners. Practice must not change the daily streak.
4. Background and resume the app, cross local midnight while following today and while browsing a historical date, and check the selected day and charts.
5. On a disposable test install, interrupt the app during completion and reopen the saved session, then check for one result and one credit. Do not clear or overwrite real user data during this test.
