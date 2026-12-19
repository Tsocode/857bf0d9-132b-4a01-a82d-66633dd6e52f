# Phase 7: Settings and hardening handover

## Status and Git checkpoint

Phase 7 is implemented locally on `phase-07-settings-hardening`. No commit or push was made. The Phase 6 staged snapshot present before this phase has been preserved; several shared files now also contain unstaged Phase 7 edits, so review both `git diff --cached` and `git diff` before creating a checkpoint. Do not push this branch directly to `main` or `master`.

## Delivered

- Replaced the previous settings screen with persistent Light, Dark and System theme selection; sound, haptic and reduced-motion switches; practice difficulty; restart confirmation; and selection-total visibility.
- Added `/how-to-play`, `/privacy` and `/about` routes. Settings reset and game-progress reset are separate actions with an in-app confirmation dialog.
- Added local selection, success, incorrect, victory and failure WAV cues. The app respects silent mode, does not request microphone access, and does not enable background recording or playback.
- Centralized preference migration and updates in `sumora.preferences.v1`, retaining compatibility mirrors for the existing theme, haptics and practice-difficulty keys.
- Added a progress-write generation barrier and crash-recoverable, scoped deletion. Reset only removes discovered `sumora.game.*` entries and explicitly allowlisted Sumora progress keys; settings and unrelated storage are preserved.
- The Settings recovery notice retries reset-marker recovery, terminal-game recovery, and preference loading; failures remain visible instead of being cleared by a no-op settings save.
- Startup and analytics/dashboard reads recover saved terminal games and journaled results idempotently. Terminal games are removed after their result is safely recorded; a matching practice pointer is cleared.
- Achievement notifications now use a durable claim/ack queue. A notification remains claimable if the result screen unmounts before its visible display interval ends.
- All app animations that previously consulted Reanimated's reduced-motion hook now combine the device setting with the in-app preference.

## Settings design

The Settings content is centered at a 520dp maximum content width with 24dp screen padding. It uses Inter Bold 28sp headings, Inter Semibold 11sp section labels, 14sp setting titles, 12sp descriptions, 20dp cards, 16dp card padding, 24dp section spacing, and 64dp minimum rows. Theme choices use 12dp corners. The custom switches are 46×26dp with 20dp thumbs and a 44dp expanded hit target. Dark mode uses the specified `#34D399` primary and `#FB7185` destructive accents; light mode uses its higher-contrast green and red theme tokens for accessible controls.

Existing results-screen timings remain intact. New sound assets are local, small WAV files; the files were synthesized specifically for Sumora and contain no third-party samples.

## Validation evidence

| Check | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm test` | Passed: 32 tests, 0 failures |
| `npm run lint` | Passed with zero errors and zero warnings. |
| `npx expo export --platform web` | Passed; all five WAV files and the new routes were bundled. |
| Browser visual smoke | Settings in dark and light, How to play, Privacy, About, and the progress-reset confirmation were opened and inspected. The reset confirmation was cancelled; no game data was deleted. Screenshots were captured as chat attachments, not saved as repository image files. |
| `npx expo-doctor` | 19/20 checks passed. The one remaining failure is the same three baseline SDK patch mismatches recorded before Phase 7: Expo 58.1.3 vs `~58.1.4`, Expo Router 58.1.0 vs `~58.1.1`, and React Native Worklets 0.13.0 vs 0.13.3. The new `expo-audio` peer dependency `expo-asset` is installed. |
| `typescript_validate_runtime` | The runtime-validation MCP tool returned a generic invocation error on all three attempts without creating a result artifact. A standalone eval plan is present at `.tsupgrader/runtime-validation/eval-plan.json`; equivalent typecheck, unit, lint, export, and browser-route checks were run directly. |
| Physical Android/iOS device QA | Not tested. Use the checklist in [pre-monetization-qa.md](../testing/pre-monetization-qa.md). |

Focused tests now cover legacy preference migration, reset scope and recovery, rejection of stale writes, corrupt reset markers, terminal game recovery, daily-result derivation, notification claim/ack retry, and sound gating.

### Analytics sizing probe

Synthetic compact analytics payloads were serialized, parsed, and aggregated using the project's `metrics()` function on the current Windows/Node environment. This is one local timing sample, not a cross-device performance guarantee.

| Synthetic attempts | UTF-8 serialized size | JSON parse | All-time aggregation |
| ---: | ---: | ---: | ---: |
| 100 | 19,015 bytes | 0.186 ms | 0.464 ms |
| 1,000 | 190,940 bytes | 1.143 ms | 0.763 ms |
| 10,000 | 1,933,090 bytes | 18.094 ms | 8.276 ms |

Analytics retention remains unbounded. At 10,000 synthetic attempts this schema occupies approximately 1.93 MB before storage-engine overhead. A future retention/compaction policy should preserve attempt idempotency and date-range accuracy.

## Recovery and known limitations

- Saved legacy terminal games that lack `finishedAt` use recovery time for their completion timestamp. The original completion time cannot be reconstructed if it was never persisted.
- Reset markers are schema-checked and limited to the explicit progress-key allowlist. If a marker is corrupt or deletion fails, the app leaves progress writes blocked and reports that recovery needs attention rather than silently continuing.
- Expo Doctor's three dependency patch mismatches predate this phase and were intentionally not upgraded here.
- `EARLIEST_DAILY_DATE` remains the provisional `2026-01-01`; confirm the real product availability date before release.
- Automated and web checks do not replace device testing for native audio, vibration strength, reduced-motion behavior, accessibility announcements, app-kill recovery, or iOS/Android layouts.
- The runtime-validation tool's result JSON was not produced because of its invocation error; the documented direct checks are the available evidence.

## Suggested handoff

Review the staged Phase 6 snapshot and unstaged Phase 7 diff separately. Keep this branch isolated, decide whether Phase 6 and Phase 7 should be separate commits, and use a pull request targeting the intended integration branch rather than pushing directly to `main` or `master`.
