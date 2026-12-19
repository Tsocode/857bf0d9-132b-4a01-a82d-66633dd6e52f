import type { Point } from './types';

export function isOrthogonallyAdjacent(a: Point, b: Point): boolean {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1;
}

export function pathSum(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0);
}

export function selectPathTile(path: number[], index: number, gridSize: number): number[] {
  if (index < 0 || index >= gridSize * gridSize) return path;
  if (path.includes(index)) {
    return path[path.length - 2] === index ? path.slice(0, -1) : path;
  }
  if (path.length === 0) return [index];
  const last = path[path.length - 1];
  const a = { row: Math.floor(last / gridSize), col: last % gridSize };
  const b = { row: Math.floor(index / gridSize), col: index % gridSize };
  return isOrthogonallyAdjacent(a, b) ? [...path, index] : path;
}
