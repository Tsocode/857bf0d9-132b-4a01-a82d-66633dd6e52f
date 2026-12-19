import type { Analytics } from './analytics';
import type { Achievement } from './daily';
import type { ResultSnapshot } from './results';

export const ACHIEVEMENT_DEFINITIONS = [
  { id: 'first-step', name: 'First Step', description: 'Complete your first daily puzzle.', icon: 'footsteps-outline' },
  { id: 'momentum', name: 'Momentum', description: 'Reach a 3-day daily streak.', icon: 'flame-outline' },
  { id: 'on-a-roll', name: 'On a Roll', description: 'Reach a 7-day daily streak.', icon: 'flash-outline' },
  { id: 'unstoppable', name: 'Unstoppable', description: 'Reach a 14-day daily streak.', icon: 'shield-outline' },
  { id: 'daily-master', name: 'Daily Master', description: 'Reach a 30-day daily streak.', icon: 'ribbon-outline' },
  { id: 'perfect-month', name: 'Perfect Month', description: 'Complete every day of a fully available month on its date.', icon: 'calendar-outline' },
  { id: 'sharp-mind', name: 'Sharp Mind', description: 'Win without incorrect submissions.', icon: 'bulb-outline' },
  { id: 'puzzle-pro', name: 'Puzzle Pro', description: 'Solve 25 unique puzzles.', icon: 'extension-puzzle-outline' },
  { id: 'century-club', name: 'Century Club', description: 'Solve 100 unique puzzles.', icon: 'medal-outline' },
  { id: 'high-roller', name: 'High Roller', description: 'Win with a score of at least 2,500.', icon: 'trophy-outline' },
  { id: 'hard-hitter', name: 'Hard Hitter', description: 'Win a Hard puzzle.', icon: 'triangle-outline' },
  { id: 'independent', name: 'Independent', description: 'Win without using hints.', icon: 'eye-off-outline' },
] as const;

export function gameplayAchievements(existing: Achievement[], analytics: Analytics, result: ResultSnapshot): Achievement[] {
  if (result.outcome !== 'victory') return existing;
  const solved = new Set([...analytics.legacyKeys, ...analytics.attempts.filter((a) => a.won).map((a) => a.puzzle)]).size + analytics.legacyUnknownSolved;
  const checks: [string, boolean][] = [
    ['sharp-mind', result.incorrectSubmissions === 0],
    ['puzzle-pro', solved >= 25],
    ['century-club', solved >= 100],
    ['high-roller', result.finalScore >= 2500],
    ['hard-hitter', result.difficulty === 'hard'],
    ['independent', result.hintsUsed === 0],
  ];
  const unlocked = new Set(existing.map((a) => a.id));
  return [...existing, ...checks.filter(([id, qualifies]) => qualifies && !unlocked.has(id))
    .map(([id]) => ({ id, unlockedAt: result.completionTimestamp }))];
}
