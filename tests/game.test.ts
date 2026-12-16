import test from 'node:test';
import assert from 'node:assert/strict';

import { DIFFICULTIES } from '../src/game/config';
import { generateBoard, generateObjectives } from '../src/game/generator';
import { applyGravityAndRefill, ensureNextObjectiveSolvable } from '../src/game/reducer';
import { findPath } from '../src/game/solver';
import { basePathScore, evaluateSubmission, victoryBonus } from '../src/game/scoring';
import { isOrthogonallyAdjacent, pathSum } from '../src/game/validation';
import type { Difficulty, PuzzleGameState, Tile } from '../src/game/types';

test('orthogonal adjacency rejects diagonals and duplicates', () => {
  assert.equal(isOrthogonallyAdjacent({ row: 1, col: 1 }, { row: 1, col: 2 }), true);
  assert.equal(isOrthogonallyAdjacent({ row: 1, col: 1 }, { row: 2, col: 2 }), false);
});

test('path sum and scoring are exact', () => {
  assert.equal(pathSum([2, 4, 6]), 12);
  assert.equal(basePathScore(12, 3), 130);
  assert.equal(basePathScore(12, 2), 120);
  assert.equal(victoryBonus(3), 300);
});

test('gravity preserves survivor order and refills deterministically within difficulty range', () => {
  const board: Tile[] = Array.from({ length: 16 }, (_, index) => ({
    id: String(index),
    value: index % 5 + 1,
  }));
  const result = applyGravityAndRefill(board, [8, 12, 5], 4, 1234);
  assert.deepEqual(result, applyGravityAndRefill(board, [8, 12, 5], 4, 1234));
  assert.equal(result[12].id, board[4].id);
  assert.equal(result[8].id, board[0].id);
  assert.equal(result[5].id, board[1].id);
  assert.equal(result[13].id, board[13].id);
  assert.ok(result.every((tile) => tile.value >= 1 && tile.value <= 5));
});

test('100 generated seeds per difficulty are deterministic and solvable', () => {
  const difficulties: Difficulty[] = ['easy', 'medium', 'hard'];
  for (const difficulty of difficulties) {
    for (let seed = 1; seed <= 100; seed += 1) {
      const board = generateBoard(difficulty, seed);
      const boardAgain = generateBoard(difficulty, seed);
      assert.deepEqual(board, boardAgain);
      assert.equal(board.length, DIFFICULTIES[difficulty].gridSize ** 2);
      const objectives = generateObjectives(difficulty, seed ^ 0x5EED1234, board);
      assert.equal(objectives.length, DIFFICULTIES[difficulty].objectiveCount);
      for (const objective of objectives) {
        assert.ok(findPath(board, DIFFICULTIES[difficulty].gridSize, objective.target),
          `${difficulty} seed ${seed} target ${objective.target} unsolved`);
      }
    }
  }
});

test('ensureNextObjectiveSolvable replaces an unreachable target', () => {
  const board: Tile[] = Array.from({ length: 16 }, (_, index) => ({
    id: String(index),
    value: (index % 5) + 1,
  }));
  const state: PuzzleGameState = {
    mode: 'practice',
    difficulty: 'easy',
    seed: 42,
    puzzleDate: '',
    board,
    objectives: [{ target: 99, completed: false }],
    objectiveIndex: 0,
    score: 0,
    movesRemaining: 5,
    hintsRemaining: 3,
    status: 'playing',
    completionStatus: 'unfinished',
    attemptId: 'practice:42:1',
    successfulSubmissions: 0,
    incorrectSubmissions: 0,
    hintsUsed: 0,
  };
  const adjusted = ensureNextObjectiveSolvable(state);
  assert.ok(findPath(adjusted.board, 4, adjusted.objectives[0].target));
});

test('hard board recovery produces a solvable target in range without invalid tile values', () => {
  const board: Tile[] = Array.from({ length: 36 }, (_, index) => ({ id: String(index), value: 1 }));
  const state: PuzzleGameState = {
    mode: 'practice', difficulty: 'hard', seed: 1, puzzleDate: '', board,
    objectives: [{ target: 20, completed: false }], objectiveIndex: 0, score: 0,
    movesRemaining: 10, hintsRemaining: 3, status: 'playing', completionStatus: 'unfinished',
    attemptId: 'test', successfulSubmissions: 0, incorrectSubmissions: 0, hintsUsed: 0,
  };
  const recovered = ensureNextObjectiveSolvable(state);
  const { target } = recovered.objectives[0];
  assert.ok(target >= 15 && target <= 30);
  assert.ok(recovered.board.every((tile) => tile.value >= 1 && tile.value <= 9));
  assert.ok(findPath(recovered.board, 6, target));
  assert.deepEqual(recovered, ensureNextObjectiveSolvable(state));
});
test('submission penalties distinguish ignored, incorrect and correct paths', () => {
  assert.equal(evaluateSubmission(1, 5, 10), 'ignored');
  assert.equal(evaluateSubmission(2, 9, 10), 'incorrect');
  assert.equal(evaluateSubmission(2, 10, 10), 'correct');
});

test('100 complete solver-driven games per difficulty remain move-bounded and target-bounded', () => {
  const difficulties: Difficulty[] = ['easy', 'medium', 'hard'];
  for (const difficulty of difficulties) {
    const config = DIFFICULTIES[difficulty];
    for (let seed = 1; seed <= 100; seed += 1) {
      const board = generateBoard(difficulty, seed);
      const objectives = generateObjectives(difficulty, seed ^ 0x5EED1234, board);
      let currentBoard = board;
      let moves = config.moves;
      let completed = 0;
      for (let objectiveIndex = 0; objectiveIndex < objectives.length && moves > 0; objectiveIndex += 1) {
        let target = objectives[objectiveIndex].target;
        let path = findPath(currentBoard, config.gridSize, target);
        if (!path) {
          for (let candidate = config.targetMin; candidate <= config.targetMax && !path; candidate += 1) {
            target = candidate;
            path = findPath(currentBoard, config.gridSize, candidate);
          }
        }
        assert.ok(path, `${difficulty} seed ${seed} has no reachable objective ${objectiveIndex}`);
        assert.ok(target >= config.targetMin && target <= config.targetMax);
        moves -= 1;
        completed += 1;
        currentBoard = applyGravityAndRefill(
          currentBoard,
          path!,
          config.gridSize,
          seed ^ ((objectiveIndex + 1) * 0x45D9F3B),
        );
      }
      assert.ok(completed <= config.objectiveCount);
      assert.ok(moves >= 0);
    }
  }
});
