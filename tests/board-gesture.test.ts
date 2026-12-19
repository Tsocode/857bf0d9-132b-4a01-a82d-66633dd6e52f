import test from 'node:test';
import assert from 'node:assert/strict';
import { createBoardGesture } from '../src/components/game/boardGesture';
import { BOARD_INSET, TILE_GAP, getTileSize } from '../src/components/game/boardLayout';
import { selectPathTile, pathSum } from '../src/game/validation';
import { basePathScore, evaluateSubmission } from '../src/game/scoring';
import { EMPTY_HINT, updateHintDisplay } from '../src/game/hintDisplay';

const width = 342;
const grid = 4;
const step = getTileSize(width, grid) + TILE_GAP;
const center = (index: number) => ({
  x: BOARD_INSET + index % grid * step + getTileSize(width, grid) / 2,
  y: BOARD_INSET + Math.floor(index / grid) * step + getTileSize(width, grid) / 2,
});

function setup() {
  let path: number[] = [];
  let original: number[] = [];
  let submissions = 0;
  const select = (index: number) => { path = selectPathTile(path, index, grid); };
  const gesture = createBoardGesture(width, grid, {
    onTap: select,
    onDragStart: () => { original = [...path]; },
    onDragTile: select,
    onDragEnd: () => { submissions += 1; },
    onDragCancel: () => { path = original; },
  });
  return { gesture, getPath: () => path, getSubmissions: () => submissions };
}

test('taps select without submitting and a fast drag visits intervening neighbors once', () => {
  const tap = setup();
  for (const index of [0, 1, 2, 3]) {
    tap.gesture.begin(center(index));
    tap.gesture.end(center(index));
  }
  assert.deepEqual(tap.getPath(), [0, 1, 2, 3]);
  assert.equal(tap.getSubmissions(), 0);

  const drag = setup();
  drag.gesture.begin(center(0));
  drag.gesture.end(center(3));
  drag.gesture.end(center(3));
  assert.deepEqual(drag.getPath(), tap.getPath());
  assert.equal(drag.getSubmissions(), 1);
  const values = [2, 4, 3, 5];
  for (const path of [tap.getPath(), drag.getPath()]) {
    const sum = pathSum(path.map((index) => values[index]));
    assert.equal(evaluateSubmission(path.length, sum, 14), 'correct');
    assert.equal(basePathScore(sum, path.length), 160);
  }
});

test('cancellation restores the existing selection without submitting', () => {
  const game = setup();
  game.gesture.begin(center(0));
  game.gesture.end(center(0));
  game.gesture.begin(center(1));
  game.gesture.move(center(2));
  game.gesture.cancel();
  game.gesture.end(center(2));
  assert.deepEqual(game.getPath(), [0]);
  assert.equal(game.getSubmissions(), 0);
});

test('backtracking removes the previous tile and duplicates or diagonals are rejected', () => {
  let path = [0, 1, 2];
  path = selectPathTile(path, 1, grid);
  assert.deepEqual(path, [0, 1]);
  assert.deepEqual(selectPathTile(path, 0, grid), [0]);
  assert.strictEqual(selectPathTile(path, 1, grid), path);
  assert.strictEqual(selectPathTile(path, 6, grid), path);
  assert.strictEqual(selectPathTile([0, 1, 2], 0, grid).length, 3);
});

test('hint sequence remains available during selection and clears at lifecycle boundaries', () => {
  const board = [2, 4, 3].map((value, index) => ({ id: String(index), value }));
  const hint = updateHintDisplay(EMPTY_HINT, { type: 'show', board, path: [1, 2] });
  assert.deepEqual(hint.path, [1, 2]);
  assert.equal(hint.message, 'Follow the numbered tiles: 4 → 3.');
  selectPathTile([], 1, grid);
  assert.deepEqual(hint.path, [1, 2]);
  assert.deepEqual(updateHintDisplay(hint, { type: 'clear' }), EMPTY_HINT);
});
