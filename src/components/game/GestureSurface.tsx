import { useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { PanResponder, View } from 'react-native';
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
type Session = {
  tracker: ReturnType<typeof createBoardGesture>;
  origin: { x: number; y: number } | null;
  pending: ((x: number, y: number) => void)[];
};

export function GestureSurface({ children, width, gridSize, disabled, ...callbacks }: Props) {
  const view = useRef<ComponentRef<typeof View>>(null);
  const latest = useRef({ width, gridSize, disabled, callbacks });
  const session = useRef<Session | null>(null);
  useEffect(() => { latest.current = { width, gridSize, disabled, callbacks }; });
  const run = (action: (x: number, y: number) => void) => {
    const active = session.current;
    if (!active) return;
    if (active.origin) action(active.origin.x, active.origin.y);
    else active.pending.push(action);
  };
  // The refs are read by responder callbacks, not during render.
  // eslint-disable-next-line react-hooks/refs
  const responder = PanResponder.create({
    onStartShouldSetPanResponderCapture: () => !latest.current.disabled && session.current === null,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (event) => {
      const { width: size, gridSize: grid, callbacks: handlers } = latest.current;
      const active: Session = { tracker: createBoardGesture(size, grid, handlers), origin: null, pending: [] };
      session.current = active;
      const { pageX, pageY } = event.nativeEvent;
      run((x, y) => active.tracker.begin({ x: pageX - x, y: pageY - y }));
      view.current?.measureInWindow((x, y) => {
        active.origin = { x, y };
        active.pending.splice(0).forEach((action) => action(x, y));
      });
    },
    onPanResponderMove: (event) => {
      const active = session.current;
      const { pageX, pageY } = event.nativeEvent;
      run((x, y) => active?.tracker.move({ x: pageX - x, y: pageY - y }));
    },
    onPanResponderRelease: (event) => {
      const active = session.current;
      const { pageX, pageY } = event.nativeEvent;
      run((x, y) => {
        active?.tracker.end({ x: pageX - x, y: pageY - y });
        if (session.current === active) session.current = null;
      });
    },
    onPanResponderTerminate: () => {
      const active = session.current;
      run(() => {
        active?.tracker.cancel();
        if (session.current === active) session.current = null;
      });
    },
  });
  return <View ref={view} {...responder.panHandlers}>{children}</View>;
}
