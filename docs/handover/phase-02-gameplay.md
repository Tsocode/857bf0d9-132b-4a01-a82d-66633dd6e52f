# Phase 2 - Sumora Gameplay Screen and Puzzle Engine

## Implementation summary

Phase 2 adds a playable number-connection puzzle to the existing Sumora Expo app. The implementation preserves the Phase 1 home screen and theme system.

The daily challenge route is connected to a seeded Medium puzzle. The practice route is connected to a randomized Medium puzzle. Bottom tabs remain hidden while gameplay is active because the existing tab layout already sets `tabBarStyle: { display: 'none' }`.

## Architecture

- `src/game/config.ts` - Easy, Medium, and Hard balancing values.
- `src/game/types.ts` - shared game and puzzle types.
- `src/game/random.ts` - deterministic Mulberry32 and seed hashing.
- `src/game/generator.ts` - deterministic board and objective generation.
- `src/game/solver.ts` - bounded orthogonal path solver.
- `src/game/validation.ts` - adjacency and sum helpers.
- `src/game/scoring.ts` - centralized path and victory scoring.
- `src/game/reducer.ts` - gravity, refill, and next-objective fallback.
- `src/hooks/usePuzzleGame.ts` - gameplay state, persistence, hints, scoring, and completion.
- `src/components/game/PuzzleBoard.tsx` - board, gesture handling, and connecting path.
- `src/components/game/GameplayComponents.tsx` - header, stats, target panel, and controls.
- `src/components/game/Overlays.tsx` - selection panel, pause modal, and result overlays.
- `src/components/game/GameplayScreen.tsx` - gameplay screen composition.
- `src/storage/gameState.ts` - per-puzzle local state persistence.
- `src/storage/statistics.ts` - compatible Phase 1 statistics persistence.
- `tests/game.test.ts` - deterministic generation and gameplay unit tests.

## Actual game rules

- Paths may move horizontally or vertically.
- Diagonal moves and reused tiles are rejected.
- Dragging back to the previous tile removes the last tile.
- A valid path requires at least two tiles and an exact target sum.
- Invalid submissions clear the selection without consuming a move.
- Successful submissions consume one move and clear all selected tiles.
- Cleared tiles are replaced through column gravity and deterministic refill.
- Hint paths do not submit automatically.
- Three hints are available per puzzle.
- Victory occurs after all objectives are completed.
- Failure occurs when moves reach zero with objectives remaining.

## Difficulty values

| Difficulty | Grid | Tile range | Target range | Objectives | Moves |
|---|---:|---:|---:|---:|---:|
| Easy | 4 x 4 | 1-5 | 6-12 | 3 | 5 |
| Medium | 5 x 5 | 1-9 | 10-20 | 5 | 7 |
| Hard | 6 x 6 | 1-9 | 15-30 | 8 | 10 |

Medium is the default daily challenge and practice difficulty.

## Design values

- Screen horizontal padding: 24 dp.
- Header height: 48 dp; controls: 44 x 44 dp.
- Statistics cards: 72 dp height, 16 dp radius, 10 dp gap.
- Target panel: 104 dp height, 20 dp radius.
- Board: square, 24 dp radius, 10 dp padding, 6 dp tile gap.
- Medium tile size is approximately 59.6 dp on a 390 dp-wide content area.
- Medium tile number size: 26 sp.
- Selection panel: 52 dp height, 14 dp radius.
- Bottom controls: 52 dp height, 14 dp radius, 10 dp gap.
- Connecting path: 6 dp, round cap and join.
- Dark gameplay colors use the centralized theme tokens, including `#0B1120`, `#151F31`, `#243247`, `#34D399`, `#A7F3D0`, `#FB7185`, `#A78BFA`, and `#FBBF24`.

## Animation and feedback

- Selection is accompanied by light haptic feedback.
- Invalid submissions use a 220 ms horizontal shake and brief error border.
- Invalid paths reset selections without consuming moves.
- Successful submissions illuminate and lock the board for 220 ms before gravity/refill.
- Successful submissions use success haptic feedback.
- Score increments use a temporary floating `+` value.
- Pause overlays use a translucent backdrop and centered modal.
- Reduced-motion support is reused from the existing Reanimated hook; haptic behavior can be disabled in Settings.

## Scoring

- Base path score: target sum x 10.
- Additional path bonus: 10 points per tile beyond two.
- Victory bonus: 100 points per unused move.
- Invalid paths award no points.
- A successful result is locked before clearing so rapid repeated events cannot award duplicate points.

## Seed and persistence behavior

Daily seeds are derived from the local calendar date as `sumora-daily-YYYY-MM-DD`. Practice uses a one-session randomized seed derived from `Date.now()`.

Unfinished puzzle state is stored under `sumora.game.<mode>.<seed>`. The saved state includes seed, date, difficulty, board, objectives, score, moves, hints, status, and completion status.

Phase 1 storage keys remain unchanged. Statistics are stored at `sumora.statistics` and remain backward compatible with the original `dayStreak`, `puzzlesSolved`, and `bestScore` fields. Completion keys and the last completed daily date are stored as optional fields.

Replaying the same completed daily key does not increment puzzles solved or the streak twice.

## Restart behavior

Restart uses the same seed and reconstructs the initial board and objectives. Current score, moves, hints, selected path, and objective state are reset. Resume and pause preserve state.

## Puzzle generation and solvability

The generator uses deterministic Mulberry32 output. It attempts to create a board whose initial objectives all have at least one valid bounded solver path. After clearing/refill, `ensureNextObjectiveSolvable` adjusts only the remaining current objective to a real adjacent pair if the board no longer contains the original target.

A deterministic patterned fallback is available if a bounded random board fails generation. This fallback has adjacent tile pairs and remains solvable.

Generation was tested over seeds 1-100 for Easy, Medium, and Hard. All 300 tested puzzles were deterministic and all listed objectives had a solver path.

## Dependencies added

- `tsx` - TypeScript test runner.
- `@types/node` - Node test typings.
- Expo lint dependencies were configured by `npx expo lint`: `eslint` and `eslint-config-expo`.

No subscription, advertising, payment, authentication, Firebase, external backend, or paid service dependencies were added.

## Actual validation commands and results

- `npm.cmd run typecheck`: passed.
- `npm.cmd test`: passed, 5 test groups, 0 failures.
- `npx.cmd expo-doctor`: 20/20 checks passed.
- `npx.cmd expo export --platform web`: passed; exported to `dist`.
- `npx.cmd expo lint`: run completed. The Phase 1 and existing template files still produced React Compiler and formatting/lint findings; the Phase 2 board, hook, and gameplay files were cleaned of their direct lint findings. Remaining lint findings are centered on pre-existing template/home animation patterns and template text.

## Test coverage

The suite tests:

- Orthogonal adjacency and diagonal rejection.
- Correct path sum.
- Centralized scoring.
- Tile gravity/refill behavior.
- Deterministic generation for 100 seeds per difficulty.
- Solver-backed objective solvability for 300 generated seeds.
- Unreachable-target fallback behavior.

Persistence and daily/streak duplicate behavior are implemented with completion keys and compatibility fields; AsyncStorage-backed browser/unit coverage was not run in this environment.

## Known bugs

- Practice "another puzzle" currently creates a deterministic restart of the practice seed shown in the route rather than always generating a new random seed after a result. A dedicated Practice configuration screen will address this.
- The existing home screen may re-render animated values according to React Compiler lint rules; runtime behavior remains functional.
- No automated physical iPhone/Android device capture was performed in this environment.

## Design deviations

- The game route uses the existing tab/shell layout and no additional bottom navigation.
- The dedicated polished victory screen is intentionally represented by the functional result overlay requested for this phase.
- Daily completion and streak fields extend the existing statistics type without removing original fields.

## Physical iPhone testing

1. Run `npx expo start --tunnel` in the project directory.
2. Open the Expo Go QR code on a physical iPhone.
3. Test the home daily card and practice card routes.
4. Drag across adjacent tiles, then backtrack to remove the last tile.
5. Test exact, low, and over-target submissions.
6. Test hint, clear, restart, pause, resume, return home, victory, and failure flows.
7. Restart the app and confirm unfinished state restoration.

No screenshots were generated because browser/device screenshot automation was not available.
