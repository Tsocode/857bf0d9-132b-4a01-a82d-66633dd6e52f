# Phase 3 - Practice Difficulty Selection, Game Balancing and Technical Corrections

## Implementation summary

Phase 3 adds the practice difficulty selection experience, persisted practice preferences and resumable practice sessions. It also corrects move consumption, invalid-submission handling, target recovery, fresh practice seeds and storage write ordering.

The home Practice card now opens the Practice selection route. Selecting a difficulty only changes the selection. Gameplay begins only after pressing Start.

The Daily route remains connected to the seeded Medium daily challenge.

## Files created

- `src/components/practice/DifficultyCard.tsx`
- `src/components/practice/DifficultyGrid.tsx`
- `src/components/practice/ResumePracticeCard.tsx`
- `src/storage/practiceSession.ts`
- `src/storage/preferences.ts`
- `tests/game.test.ts` was expanded.

## Files modified

- `app/practice.tsx`
- `src/theme/colors.ts`
- `src/hooks/usePuzzleGame.ts`
- `src/game/scoring.ts`
- `src/game/generator.ts`
- `src/game/reducer.ts`
- `src/game/solver.ts`
- `src/components/game/PuzzleBoard.tsx`
- `src/components/game/GameplayScreen.tsx`
- `src/components/game/Overlays.tsx`
- `src/storage/gameState.ts`
- `src/storage/statistics.ts`

## Navigation

The Practice route accepts `difficulty` and `seed` query parameters. Valid combinations route into the gameplay screen. Invalid or missing parameters return to the Practice selection screen safely.

Examples:

- `/practice?difficulty=easy&seed=123456`
- `/practice?difficulty=medium&seed=123456`
- `/practice?difficulty=hard&seed=123456`

Back navigation on the selection screen returns to `/`. Difficulty and gameplay routes do not add bottom tab navigation.

## Exact design values

- Horizontal padding: 24 dp.
- Maximum content width: 520 dp.
- Header height: 44 dp.
- Header back and right spacer: 44 x 44 dp.
- Header radius: 14 dp.
- Hero title: Inter Bold, 30 sp, 36 dp line height, -1 letter spacing.
- Hero description: Inter Regular, 14 sp, 20 dp line height.
- Difficulty card height: 124 dp.
- Card radius: 20 dp.
- Card padding: 16 dp.
- Card gap: 16 dp.
- Card title: Inter Bold, 21 sp, 26 dp line height.
- Card description: Inter Regular, 12 sp, 17 dp line height.
- Illustration: 64 x 64 dp, 14 dp radius.
- Illustrations use programmatic 4 x 4, 5 x 5 or 6 x 6 grids.
- Selection indicator: 20 dp diameter.
- Selected border: 2 dp primary accent.
- Unselected border: 2 dp standard border to prevent layout shift.
- Information panel: approximately 67 dp height, 16 dp radius.
- Start button: 56 dp height, 17 dp radius.
- Footer label: 11 sp.

Dark exact additions:

- Easy accent: `#34D399`
- Easy illustration: `#153C36`
- Medium accent: `#FBBF24`
- Medium illustration: `#3B3020`
- Hard accent: `#A78BFA`
- Hard illustration: `#292443`

Corresponding light-theme values are centralized in `src/theme/colors.ts`.

## Difficulty configuration

| Difficulty | Grid | Tiles | Target | Objectives | Moves |
|---|---:|---:|---:|---:|---:|
| Easy | 4 x 4 | 1-5 | 6-12 | 3 | 5 |
| Medium | 5 x 5 | 1-9 | 10-20 | 5 | 7 |
| Hard | 6 x 6 | 1-9 | 15-30 | 8 | 10 |

Medium is the default for new users and remains persisted after future selections.

## Updated gameplay rules

- Any validly connected path containing at least two tiles consumes one move.
- Single-tile touches do not consume moves.
- Cancelled gestures do not consume moves.
- Backtracking and Clear do not consume moves.
- Hints do not consume moves.
- A correct sum completes the active objective and awards points.
- An incorrect sum consumes one move, removes no board tiles and awards no points.
- After an incorrect submission, the UI shows `Incorrect sum · 1 move used`.
- Victory takes precedence if the final objective is completed with the final move.
- Failure occurs when no moves remain while objectives are incomplete.

## Solvability strategy

Daily boards remain seed-deterministic. Objectives are generated from targets that have a bounded solver path on the initial board.

After gravity/refill, `ensureNextObjectiveSolvable` follows this deterministic order:

1. Preserve the active target if it remains in range and solvable.
2. Search remaining objectives for one that is in range and solvable, moving it into the active position.
3. Search every target from the configured minimum through maximum and select the first bounded solvable target.
4. If no target is solvable, apply a bounded board recovery: adjust enough adjacent tiles in the first row to sum to the minimum target, keeping tile values in range.

The recovery uses no unbounded search and never emits a target outside the current difficulty range.

## Practice persistence

The active practice pointer is stored at `sumora.practice.active.v1` with:

- Seed.
- Difficulty.
- Last-updated timestamp.
- `unfinished` status.
- Storage schema version 1.

The preferred difficulty is stored at `sumora.preferences.practiceDifficulty`.

Opening Practice restores the preference and checks for an unfinished practice session. Corrupt, missing or outdated pointers are ignored safely.

Starting a new practice puzzle while a saved session exists requires confirmation before abandoning progress.

## Fresh puzzle and restart behavior

Restart reconstructs the current puzzle using the current seed. It resets board, objectives, score, moves and hints.

Another Puzzle generates a new collision-resistant practice seed using time, a monotonically increasing counter and a randomized component. A repeated seed is deterministically XOR-adjusted.

Daily replay continues to reuse the same date-derived seed.

## Completion and storage integrity

Game state writes are serialized through a per-storage queue so older writes cannot finish after newer writes.

Statistics writes are also serialized.

Completion keys distinguish daily and practice puzzles. Practice completion does not add to the daily streak. Repeated daily replay uses the same completion key and cannot add duplicate solved-puzzle or streak records.

Failure does not count as solved.

## Automated test results

Command: `npm test`

Passed: 7 test groups, 0 failures.

The suite includes:

- 100 deterministic and solvable seeds per difficulty.
- 100 complete solver-driven games per difficulty.
- Submission penalty classification.
- Orthogonal and diagonal adjacency.
- Gravity/refill behavior.
- Target-range and recovery behavior.
- Scoring and victory bonus behavior.

Full-game simulation passed for Easy, Medium and Hard over 100 seeds each, with every completed target in its configured range and all moves remaining move-bounded.

## Actual validation commands

- `npm run typecheck`: passed.
- `npm test`: passed, 7 test groups.
- `npx expo-doctor`: 20/20 checks passed.
- `npx expo lint`: passed with no remaining findings.
- `npx expo export --platform web`: passed and exported to `dist`.

## Animations

- Screen entrance: opacity 0 to 1 and translate Y 8 to 0 over 280 ms.
- Difficulty card press: scale 1 to 0.985 over 90 ms, return over 150 ms.
- Card indicator: scale 0.85 to 1 over 180 ms.
- Card border: primary accent transition over 160 ms conceptually; no card dimensions change.
- Start press: scale 1 to 0.97 over 90 ms.
- Invalid submission: existing 220 ms shake and error feedback.
- Reduced-motion and haptic preferences reuse existing application behavior.

## Accessibility

- Difficulty cards expose radio-role labels and selected state.
- Controls maintain at least 44 dp targets.
- Decorative grid illustrations are excluded from screen-reader important elements.
- Text, selected borders and checkmarks are not color-only indicators.

## Remaining limitations

- No physical iPhone or Android device verification was performed.
- No automated screenshot of the running app was available in this environment.
- AsyncStorage-native persistence was not executed in a device test; mocked/unit storage behavior remains limited to logic coverage.
- The dedicated polished victory screen is not implemented.

## Physical iPhone testing

1. Run `npx expo start --tunnel`.
2. Open the QR code in Expo Go on the iPhone.
3. Open Practice and verify Easy, Medium and Hard selection.
4. Verify that Start does not begin early and no duplicate navigation occurs.
5. Complete, incorrectly submit and backtrack through several paths.
6. Verify incorrect sums consume moves but retain board tiles.
7. Restart and confirm the same seed.
8. Close and reopen the app to verify practice-session restoration.
9. Test invalid Practice route parameters if needed.
