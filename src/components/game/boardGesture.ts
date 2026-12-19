import { getTileIndexAt, getTileSize, isDragGesture } from './boardLayout';

type Point = { x: number; y: number };
type Callbacks = {
  onTap: (index: number) => void;
  onDragStart: () => void;
  onDragTile: (index: number) => void;
  onDragEnd: () => void;
  onDragCancel: () => void;
};

export function createBoardGesture(width: number, gridSize: number, callbacks: Callbacks) {
  let start: Point | null = null;
  let last: Point | null = null;
  let startIndex: number | null = null;
  let lastIndex: number | null = null;
  let dragging = false;

  const visit = (point: Point) => {
    const index = getTileIndexAt(point.x, point.y, width, gridSize);
    if (index !== null && index !== lastIndex) {
      lastIndex = index;
      callbacks.onDragTile(index);
    }
  };
  const move = (point: Point) => {
    if (!start || !last || startIndex === null) return;
    if (!dragging && isDragGesture(point.x - start.x, point.y - start.y)) {
      dragging = true;
      callbacks.onDragStart();
      lastIndex = startIndex;
      callbacks.onDragTile(startIndex);
    }
    if (dragging) {
      const distance = Math.hypot(point.x - last.x, point.y - last.y);
      const steps = Math.max(1, Math.ceil(distance / Math.max(1, getTileSize(width, gridSize) / 4)));
      for (let i = 1; i <= steps; i += 1) {
        visit({ x: last.x + (point.x - last.x) * i / steps, y: last.y + (point.y - last.y) * i / steps });
      }
    }
    last = point;
  };

  return {
    begin(point: Point) {
      const index = getTileIndexAt(point.x, point.y, width, gridSize);
      if (index === null) return false;
      start = point;
      last = point;
      startIndex = index;
      lastIndex = null;
      dragging = false;
      return true;
    },
    move,
    end(point: Point) {
      if (!start || startIndex === null) return;
      move(point);
      const shouldSubmit = dragging;
      const tapIndex = startIndex;
      const releasedIndex = getTileIndexAt(point.x, point.y, width, gridSize);
      start = null;
      last = null;
      startIndex = null;
      dragging = false;
      if (shouldSubmit) callbacks.onDragEnd();
      else if (releasedIndex === tapIndex) callbacks.onTap(tapIndex);
    },
    cancel() {
      const wasDragging = dragging;
      start = null;
      last = null;
      startIndex = null;
      dragging = false;
      if (wasDragging) callbacks.onDragCancel();
    },
  };
}
