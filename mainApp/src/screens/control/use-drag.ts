import type { PointerEvent } from "react";

/**
 * Pointer handlers for a drag surface: press anywhere jumps there, then it follows the pointer
 * (captured, so it keeps tracking outside the element). `onMove` gets the position inside the
 * element's box, 0–1 on each axis, not clamped. Give the element `touch-none` so a drag doesn't
 * scroll the page.
 */
export function useDrag(onMove: (x: number, y: number) => void) {
  const move = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    onMove((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  };
  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      move(e);
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e);
    },
  };
}
