import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Box } from "@/hooks/use-anchor-box";

/**
 * lg: the active item's highlight as one element (`box`, nav-relative) that slides to the new
 * item on a click, and can be grabbed on the active item and dragged along the column: it
 * follows the pointer, the nearest item lights up (`shown`), and on release it snaps there and
 * that section opens. `consumeDrag()` tells the click that follows a drag to do nothing.
 */
export function useDragPill(enabled: boolean, activeIndex: number, open: (index: number) => void) {
  const navRef = useRef<HTMLElement>(null);
  const [rects, setRects] = useState<Box[]>([]);
  const [dragTop, setDragTop] = useState<number | null>(null);
  const [pending, setPending] = useState<number | null>(null);
  const drag = useRef<{ startY: number; startTop: number; moved: boolean } | null>(null);
  const justDragged = useRef(false);

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!enabled || !nav) return;
    const measure = () =>
      setRects(
        [...nav.querySelectorAll<HTMLElement>(":scope > button")].map((b) => ({
          top: b.offsetTop,
          height: b.offsetHeight,
          left: b.offsetLeft,
          width: b.offsetWidth,
        })),
      );
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(nav);
    return () => ro.disconnect();
  }, [enabled]);

  // the route caught up with the snapped item
  useEffect(() => setPending(null), [activeIndex]);

  const nearest = (top: number) =>
    rects.reduce((best, r, i) => (Math.abs(r.top - top) < Math.abs(rects[best].top - top) ? i : best), 0);
  const shown = dragTop !== null ? nearest(dragTop) : (pending ?? activeIndex);
  const base = rects[shown];
  const box = base ? { ...base, top: dragTop ?? base.top } : null;

  const itemProps = (i: number) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (i !== activeIndex || e.button !== 0 || !rects[i]) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { startY: e.clientY, startTop: rects[i].top, moved: false };
    },
    onPointerMove: (e: React.PointerEvent<HTMLButtonElement>) => {
      const d = drag.current;
      if (!d) return;
      const dy = e.clientY - d.startY;
      if (!d.moved && Math.abs(dy) < 4) return;
      d.moved = true;
      const min = rects[0].top;
      const max = rects[rects.length - 1].top;
      setDragTop(Math.min(max, Math.max(min, d.startTop + dy)));
    },
    onPointerUp: () => {
      const d = drag.current;
      drag.current = null;
      if (!d?.moved || dragTop === null) return;
      justDragged.current = true;
      const to = nearest(dragTop);
      setDragTop(null);
      if (to !== activeIndex) {
        setPending(to);
        open(to);
      }
    },
    onPointerCancel: () => {
      drag.current = null;
      setDragTop(null);
    },
  });

  const consumeDrag = () => {
    const was = justDragged.current;
    justDragged.current = false;
    return was;
  };

  return { navRef, box, shown, dragging: dragTop !== null, itemProps, consumeDrag };
}

