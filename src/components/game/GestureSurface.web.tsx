import { useRef, type ReactNode } from 'react';
import { createBoardGesture } from './boardGesture';

type Props = {
  children: ReactNode;
  width: number;
  gridSize: number;
  disabled: boolean;
  onTap: (index: number) => void;
  onDragStart: () => void;
  onDragTile: (index: number) => void;
  onDragEnd: () => void;
  onDragCancel: () => void;
};

export function GestureSurface({ children, width, gridSize, disabled, ...callbacks }: Props) {
  const gesture = useRef<ReturnType<typeof createBoardGesture> | null>(null);
  const pointer = useRef<number | null>(null);
  return (
    <div
      style={{ width: '100%', touchAction: 'none' }}
      onPointerDown={(event) => {
        if (disabled || pointer.current !== null || event.button !== 0) return;
        const rect = event.currentTarget.getBoundingClientRect();
        const tracker = createBoardGesture(width, gridSize, callbacks);
        if (!tracker.begin({ x: event.clientX - rect.left, y: event.clientY - rect.top })) return;
        gesture.current = tracker;
        pointer.current = event.pointerId;
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (event.pointerId !== pointer.current) return;
        const rect = event.currentTarget.getBoundingClientRect();
        gesture.current?.move({ x: event.clientX - rect.left, y: event.clientY - rect.top });
      }}
      onPointerUp={(event) => {
        if (event.pointerId !== pointer.current) return;
        const rect = event.currentTarget.getBoundingClientRect();
        const tracker = gesture.current;
        gesture.current = null;
        pointer.current = null;
        tracker?.end({ x: event.clientX - rect.left, y: event.clientY - rect.top });
      }}
      onPointerCancel={(event) => {
        if (event.pointerId !== pointer.current) return;
        gesture.current?.cancel();
        gesture.current = null;
        pointer.current = null;
      }}
      onLostPointerCapture={() => {
        gesture.current?.cancel();
        gesture.current = null;
        pointer.current = null;
      }}
      onClickCapture={(event) => {
        if (event.detail > 0) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
    >
      {children}
    </div>
  );
}
