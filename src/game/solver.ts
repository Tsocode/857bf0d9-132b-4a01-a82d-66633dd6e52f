import type { Tile } from './types';

export type BoardPath = number[];

export function findPath(board: Tile[], gridSize: number, target: number, maxDepth = 7): BoardPath | null {
  const seen = new Set<string>();

  const dfs = (index: number, sum: number, path: number[]): BoardPath | null => {
    if (path.length >= 2 && sum === target) return [...path];
    if (path.length >= maxDepth || sum >= target) return null;
    const row = Math.floor(index / gridSize);
    const col = index % gridSize;
    const neighbors = [
      row > 0 ? index - gridSize : -1,
      row < gridSize - 1 ? index + gridSize : -1,
      col > 0 ? index - 1 : -1,
      col < gridSize - 1 ? index + 1 : -1,
    ];
    for (const next of neighbors) {
      if (next < 0 || seen.has(String(next))) continue;
      seen.add(String(next));
      const result = dfs(next, sum + board[next].value, [...path, next]);
      seen.delete(String(next));
      if (result) return result;
    }
    return null;
  };

  for (let start = 0; start < board.length; start += 1) {
    seen.add(String(start));
    const result = dfs(start, board[start].value, [start]);
    seen.delete(String(start));
    if (result) return result;
  }
  return null;
}
