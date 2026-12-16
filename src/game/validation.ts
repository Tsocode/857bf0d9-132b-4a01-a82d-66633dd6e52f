import type { Point } from './types';

export function isOrthogonallyAdjacent(a: Point, b: Point): boolean {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1;
}

export function pathSum(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0);
}
