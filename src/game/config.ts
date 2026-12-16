import type { Difficulty } from './types';

export type DifficultyConfig = {
  gridSize: number;
  tileMin: number;
  tileMax: number;
  targetMin: number;
  targetMax: number;
  objectiveCount: number;
  moves: number;
};

export const DIFFICULTIES: Record<Difficulty, DifficultyConfig> = {
  easy: { gridSize: 4, tileMin: 1, tileMax: 5, targetMin: 6, targetMax: 12, objectiveCount: 3, moves: 5 },
  medium: { gridSize: 5, tileMin: 1, tileMax: 9, targetMin: 10, targetMax: 20, objectiveCount: 5, moves: 7 },
  hard: { gridSize: 6, tileMin: 1, tileMax: 9, targetMin: 15, targetMax: 30, objectiveCount: 8, moves: 10 },
};
