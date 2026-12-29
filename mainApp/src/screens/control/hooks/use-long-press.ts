import { useRef, type PointerEvent } from "react";

const LONG_PRESS_MS = 500;
/** A press that moves farther than this (px) is a scroll or a drag, not a long press. */
const MOVE_TOLERANCE = 10;

/**
 * Tap vs long press on one element: returns the pointer handlers to spread on it. A long press
 * (500 ms, cancelled by a 10 px move) calls `onLongPress`, and the click that follows it is not a
 * tap. No context menu or iOS callout.
 */
export function useLongPress({ onTap, onLongPress }: { onTap: () => void; onLongPress: () => void }) {
  const press = useRef<{ timer: number; x: number; y: number; long: boolean } | null>(null);
  const cancel = () => {
    if (press.current) clearTimeout(press.current.timer);
  };
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.button !== 0) return;
      cancel();
      const p = { x: e.clientX, y: e.clientY, long: false, timer: 0 };
      p.timer = window.setTimeout(() => {
        p.long = true;
        onLongPress();
      }, LONG_PRESS_MS);
      press.current = p;
    },
    onPointerMove: (e: PointerEvent) => {
      const p = press.current;
      if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > MOVE_TOLERANCE) cancel();
    },
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
    onClick: () => {
      if (!press.current?.long) onTap();
      press.current = null;
    },
    onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
  };
}
