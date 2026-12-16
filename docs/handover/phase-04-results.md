# Phase 4 - Premium Victory, Failure and Results Experience

## Implementation summary

Phase 4 replaces the temporary gameplay result modal with a dedicated `/results` Expo Router screen. The result route restores a typed, immutable local snapshot by result identifier.

The implementation includes:

- Dedicated victory and failure layouts.
- Programmatic trophy and hourglass-style illustrations.
- Animated final-score count-up.
- Three-star rating.
- Accuracy and personal-best presentation.
- Daily and practice completion feedback.
- Native Share API with web clipboard fallback.
- Persistent result history.
- Fresh practice replay and same-seed daily/practice retry navigation.
- Victory/failure terminal navigation after gameplay result processing.

## Files created

- `app/results.tsx`
- `src/components/results/ResultsScreen.tsx`
- `src/components/results/Confetti.tsx`
- `src/game/results.ts`
- `src/game/rating.ts`
- `src/storage/results.ts`
- `tests/results.test.ts`

## Files modified

- `src/game/types.ts`
- `src/hooks/usePuzzleGame.ts`
- `src/theme/colors.ts`
- `src/components/game/GameplayScreen.tsx`
- `src/storage/gameState.ts`
- `src/storage/statistics.ts`

The temporary `ResultOverlay` remains exported for compatibility but the active gameplay flow no longer renders it.

## Exact design values

- Horizontal padding: 24 dp.
- Maximum content width: 520 dp.
- Header height: 44 dp.
- Header controls: 44 x 44 dp.
- Victory/failure illustration outer circle: 114 dp.
- Illustration inner circle: 94 dp.
- Heading: Inter Bold, 30 sp, 36 dp line height, -0.8 letter spacing.
- Supporting text: Inter Regular, 14 sp, 20 dp line height.
- Standard star: 32 dp.
- Center star: 38 dp.
- Star gap: 12 dp.
- Final score card: minimum 112 dp height, 22 dp radius.
- Final score: Inter Bold, 42 sp, 48 dp line height.
- Performance cards: 82 dp height, 16 dp radius, 9 dp gap.
- Performance values: Inter Bold, 23 sp.
- Performance labels: Inter Regular, 11 sp.
- Feedback panel: minimum 54 dp, 14 dp radius.
- Primary action: 54 dp height, 16 dp radius.
- Secondary actions: 48 dp height, 14 dp radius, 12 dp gap.

Dark result tokens are centralized in `src/theme/colors.ts`:

- Victory surface: `#153C36`
- Victory icon surface: `#1B4A3E`
- Failure surface: `#3B3020`
- Failure icon surface: `#4A3820`
- Reward accent: `#FBBF24`
- Inactive star: `#243247`
- Secondary mint: `#6EE7B7`

## Result data model

`src/game/results.ts` defines `ResultSnapshot` with:

- Result and attempt identifiers.
- Puzzle ID and seed.
- Mode, difficulty and puzzle date.
- Completion timestamp.
- Outcome.
- Final and previous-best score.
- Personal-best status.
- Objective and move totals.
- Submission counts.
- Accuracy.
- Star rating.
- Hints used.
- Daily-streak increase status.
- Schema version 1.

Snapshots are persisted under `sumora.results.v1`.

History is bounded to 50 snapshots. Duplicate result IDs are not inserted again.

## Rating rules

Victory:

- 3 stars: zero incorrect submissions.
- 2 stars: exactly one incorrect submission.
- 1 star: two or more incorrect submissions.

Failure:

- 1 star: at least half of objectives completed.
- 0 stars: fewer than half completed.

Rules are centralized in `src/game/rating.ts` and tested at boundaries.

## Accuracy

Accuracy is successful submitted paths divided by all move-consuming submitted paths, multiplied by 100 and rounded to the nearest integer.

Single-tile touches and cancelled gestures do not count. Clear, hints and backtracking do not count. If no move-consuming submissions exist, the result screen displays an em dash.

## Personal best

The previous best is captured before the terminal result processes statistics. The personal-best message appears only for victory scores greater than that captured previous best. It is not derived after the statistics write.

Daily replay completion updates the completion key and best score without duplicating solved-puzzle or streak credit.

## Navigation

When a terminal game state receives a persisted result identifier, gameplay is replaced by `/results?id=<encoded-result-id>`.

Daily victory:

- Primary: Keep playing -> Practice difficulty selection.
- Share: native or web sharing.
- Home: main screen.

Practice victory:

- Primary: Another puzzle -> fresh seed with the same difficulty.
- Share: native or web sharing.
- Home: main screen.

Failure:

- Primary: Try again -> same seed and difficulty.
- Practice: difficulty selection.
- Home: main screen.

Missing or corrupted snapshots show `Result unavailable` with a working Return home action.

## Sharing

Native sharing uses React Native `Share`.

On web, the app uses the supported Web Share API when available and falls back to the browser clipboard where available. Sharing failures are caught without changing game or statistics state.

Share text contains only mode, difficulty/date, stars, score, targets and accuracy.

## Persistence and integrity

Terminal result processing is guarded by a one-time ref.

Result writes use a serialized queue and reject duplicate result IDs. Existing Phase 1-3 keys remain separate.

Practice sessions are cleared when gameplay reaches victory or failure.

Viewing or sharing a result does not process statistics again.

## Motion

- Result entrance: opacity 0 to 1 and translate Y 12 to 0 over 280 ms.
- Victory trophy: implemented with programmatic SVG and result entrance; target specification is 550 ms.
- Confetti: 20 lightweight particles with a 1,200 ms outward/fade animation.
- Stars: 32/38 dp star presentation.
- Score count: ease-out style count from zero to final score over 800 ms.
- Failure: no confetti or aggressive shake.
- Reduced-motion mode immediately displays the final score and disables result motion/confetti.

## Automated tests

Command: `npm test`

Passed: 13 test groups, 0 failures.

Coverage includes:

- Accuracy including zero-submission handling.
- Victory/failure star boundaries.
- Personal-best snapshot behavior.
- Share text formatting.
- Existing gameplay, scoring and gravity tests.
- 300 complete simulated games.

The 300-game simulation processed 1,600 objectives. One original target was not solvable on the simulated board; this is not a measurement of actual board recovery.

No exact preserved/reordered/replaced instrumentation was added, so those categories are not fabricated in this report.

## Puzzle recovery measurement

Across 100 seeds for Easy, Medium and Hard, 300 complete simulated runs processed 1,600 objectives.

- Original targets not solvable on the simulated board: 1.
- Actual board recovery count and percentage: not measured; the simulation chooses a replacement target independently rather than calling the game's recovery function.
- All targets remained within configured difficulty ranges.
- Solver execution remained bounded.

## Actual validation

- `npm run typecheck`: passed.
- `npm test`: passed, 13 test groups.
- `npx expo lint`: passed with no findings.
- `npx expo-doctor`: 20/20 checks passed.
- `npx expo export --platform web`: passed and exported to `dist`.

## Remaining limitations

- No physical iPhone or Android verification was performed.
- No actual victory/failure screenshots were generated.
- Confetti particles are lightweight and do not intercept touch events.
- Native clipboard fallback is browser-dependent.

## Physical iPhone testing

1. Run `npx expo start --tunnel`.
2. Open the app on a physical iPhone.
3. Complete a puzzle and verify victory navigation and the result snapshot.
4. Use enough incorrect submissions to reach a lower star result.
5. Use final-move failure and verify Try again, Practice and Home actions.
6. Verify Share result using the native share sheet.
7. Restart the app and reopen the result history route only from a known result identifier.
8. Verify reduced-motion and haptic preference behavior.
