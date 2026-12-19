import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD_INSET, TILE_GAP, getTileIndexAt, getTileSize, isDragGesture } from '../src/components/game/boardLayout';

test('only a drag submits on release; taps and minor touch movement do not', () => {
  assert.equal(isDragGesture(0, 0), false);
  assert.equal(isDragGesture(3, 4), false);
  assert.equal(isDragGesture(8, 0), true);
  assert.equal(isDragGesture(0, -9), true);
});

test('boards fit and map tile centers correctly for all supported grid sizes', () => {
  for (const width of [250, 342, 472]) {
    for (const gridSize of [4, 5, 6]) {
      const size = getTileSize(width, gridSize);
      assert.ok(size * gridSize + TILE_GAP * (gridSize - 1) <= width - BOARD_INSET * 2);
      for (let row = 0; row < gridSize; row++) {
        for (let column = 0; column < gridSize; column++) {
          const x = BOARD_INSET + column * (size + TILE_GAP) + size / 2;
          const y = BOARD_INSET + row * (size + TILE_GAP) + size / 2;
          assert.equal(getTileIndexAt(x, y, width, gridSize), row * gridSize + column);
        }
      }
      assert.equal(getTileIndexAt(BOARD_INSET - 1, BOARD_INSET, width, gridSize), null);
      assert.equal(getTileIndexAt(BOARD_INSET + size + 2, BOARD_INSET + size / 2, width, gridSize), null);
    }
  }
});
