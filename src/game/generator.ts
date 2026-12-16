import { DIFFICULTIES } from './config';
import { mulberry32 } from './random';
import { findPath } from './solver';
import type { Difficulty, Objective, Tile } from './types';

export function generateBoard(difficulty: Difficulty, seed: number): Tile[] {
  const config = DIFFICULTIES[difficulty];
  const random = mulberry32(seed);
  const gridSize = config.gridSize;
  for (let puzzleAttempt = 0; puzzleAttempt < 12; puzzleAttempt += 1) {
    const board = Array.from({ length: gridSize * gridSize }, (_, index) => ({
      id: `${seed}-${puzzleAttempt}-${index}`,
      value: config.tileMin + Math.floor(random() * (config.tileMax - config.tileMin + 1)),
    }));
    const objectives = generateObjectives(difficulty, seed ^ (puzzleAttempt * 0x9E3779B9), board);
    if (objectives.every((objective) => findPath(board, gridSize, objective.target))) return board;
  }

  // Bounded fallback: preserve deterministic output and make every objective adjacent-pair solvable.
  const board = Array.from({ length: gridSize * gridSize }, (_, index) => ({
    id: `${seed}-fallback-${index}`,
    value: index % 2 === 0 ? config.tileMin : Math.min(config.tileMax, config.tileMin + 1),
  }));
  return board;
}

export function generateObjectives(difficulty: Difficulty, seed: number, board: Tile[]): Objective[] {
  const config = DIFFICULTIES[difficulty];
  const random = mulberry32(seed ^ 0x9E3779B9);
  const objectives: Objective[] = [];

  for (let objectiveIndex = 0; objectiveIndex < config.objectiveCount; objectiveIndex += 1) {
    let target = config.targetMin + Math.floor(random() * (config.targetMax - config.targetMin + 1));
    let path = findPath(board, config.gridSize, target);
    let attempts = 0;
    while (!path && attempts < 40) {
      target = config.targetMin + Math.floor(random() * (config.targetMax - config.targetMin + 1));
      path = findPath(board, config.gridSize, target);
      attempts += 1;
    }
    if (!path) {
      for (let candidate = config.targetMin; candidate <= config.targetMax && !path; candidate += 1) {
        const candidatePath = findPath(board, config.gridSize, candidate);
        if (candidatePath) {
          target = candidate;
          path = candidatePath;
        }
      }
    }
    objectives.push({ target, completed: false });
  }
  return objectives;
}
