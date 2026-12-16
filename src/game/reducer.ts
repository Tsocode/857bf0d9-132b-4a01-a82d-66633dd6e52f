import { DIFFICULTIES } from './config';
import { mulberry32 } from './random';
import { findPath } from './solver';
import type { PuzzleGameState, Tile } from './types';

export function applyGravityAndRefill(
  board: Tile[],
  clearedIndexes: number[],
  gridSize: number,
  seed: number,
): Tile[] {
  const next = new Array<Tile>(board.length);
  const config = DIFFICULTIES[getDifficultyName(gridSize)];
  const random = mulberry32(seed);
  const cleared = new Set(clearedIndexes);

  for (let col = 0; col < gridSize; col += 1) {
    const survivors: Tile[] = [];
    for (let row = gridSize - 1; row >= 0; row -= 1) {
      const index = row * gridSize + col;
      if (!cleared.has(index)) survivors.push(board[index]);
    }
    for (let row = gridSize - 1; row >= 0; row -= 1) {
      const survivor = survivors[gridSize - 1 - row];
      const targetIndex = row * gridSize + col;
      if (survivor) {
        next[targetIndex] = survivor;
      } else {
        next[targetIndex] = {
          id: `${seed}-${targetIndex}-${row}`,
          value: config.tileMin + Math.floor(random() * (config.tileMax - config.tileMin + 1)),
        };
      }
    }
  }
  return next;
}

function getDifficultyName(gridSize: number): 'easy' | 'medium' | 'hard' {
  if (gridSize === 4) return 'easy';
  if (gridSize === 6) return 'hard';
  return 'medium';
}

export function ensureNextObjectiveSolvable(state: PuzzleGameState): PuzzleGameState {
  if (state.objectiveIndex >= state.objectives.length) return state;
  const config = DIFFICULTIES[state.difficulty];
  const objective = state.objectives[state.objectiveIndex];
  if (objective.target >= config.targetMin && objective.target <= config.targetMax &&
      findPath(state.board, config.gridSize, objective.target)) return state;

  const remaining = state.objectives
    .slice(state.objectiveIndex)
    .map((candidate, offset) => ({ candidate, index: state.objectiveIndex + offset }));
  for (const { candidate, index } of remaining) {
    if (candidate.target >= config.targetMin && candidate.target <= config.targetMax &&
        findPath(state.board, config.gridSize, candidate.target)) {
      const objectives = [...state.objectives];
      const [selected] = objectives.splice(index, 1);
      objectives.splice(state.objectiveIndex, 0, selected);
      return { ...state, objectives };
    }
  }

  for (let target = config.targetMin; target <= config.targetMax; target += 1) {
    if (findPath(state.board, config.gridSize, target)) {
      const objectives = [...state.objectives];
      objectives[state.objectiveIndex] = { target, completed: false };
      return { ...state, objectives };
    }
  }

  const board = [...state.board];
  const target = config.targetMin;
  const tileCount = Math.max(2, Math.ceil(target / config.tileMax));
  if (tileCount > config.gridSize || tileCount * config.tileMin > target) {
    throw new Error(`Cannot recover an in-range target for ${state.difficulty}`);
  }
  let remainder = target - tileCount * config.tileMin;
  for (let index = 0; index < tileCount; index += 1) {
    const extra = Math.min(remainder, config.tileMax - config.tileMin);
    board[index] = { ...board[index], value: config.tileMin + extra };
    remainder -= extra;
  }
  const objectives = [...state.objectives];
  objectives[state.objectiveIndex] = { target, completed: false };
  return { ...state, board, objectives };
}
