export const BOARD_INSET = 11;
export const TILE_GAP = 6;

export function isDragGesture(dx: number, dy: number): boolean {
  return Math.hypot(dx, dy) >= 8;
}

export function getTileSize(boardWidth: number, gridSize: number): number {
  if (gridSize <= 0) return 0;
  return Math.max(0, Math.floor((boardWidth - BOARD_INSET * 2 - TILE_GAP * (gridSize - 1)) / gridSize));
}

export function getTileIndexAt(x: number, y: number, boardWidth: number, gridSize: number): number | null {
  const tileSize = getTileSize(boardWidth, gridSize);
  if (!tileSize || x < BOARD_INSET || y < BOARD_INSET) return null;
  const localX = x - BOARD_INSET;
  const localY = y - BOARD_INSET;
  const column = Math.floor(localX / (tileSize + TILE_GAP));
  const row = Math.floor(localY / (tileSize + TILE_GAP));
  if (column >= gridSize || row >= gridSize ||
      localX - column * (tileSize + TILE_GAP) > tileSize ||
      localY - row * (tileSize + TILE_GAP) > tileSize) return null;
  return row * gridSize + column;
}
