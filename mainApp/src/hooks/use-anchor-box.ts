import { useLayoutEffect, useState } from "react";

/**
 * Where the desktop menu goes on a page with a `[data-nav-anchor]` block (the presets): its size
 * from the presets, its place by the wheel (see TabBar). Viewport coords, kept up to date; null when off.
 */
export type Box = { top: number; height: number; left: number; width: number };

// The box last measured on Control, relative to the viewport's middle and in rem (the root font
// scales with the viewport), so Settings and Effects can put the menu in the same place and size
// (the user). Kept across reloads; without it they use the CSS fallback.
const NAV_BOX_KEY = "lumvia-nav-box";
const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;

function saveBox(b: Box) {
  const r = rem();
  const rel = { top: (b.top - innerHeight / 2) / r, height: b.height / r, left: (b.left - innerWidth / 2) / r, width: b.width / r };
  try {
    localStorage.setItem(NAV_BOX_KEY, JSON.stringify(rel));
  } catch {
    // storage full or blocked: the other pages just use the fallback
  }
}

function savedBox(): Box | null {
  try {
    const rel = JSON.parse(localStorage.getItem(NAV_BOX_KEY) ?? "null") as Box | null;
    if (!rel) return null;
    const r = rem();
    return { top: innerHeight / 2 + rel.top * r, height: rel.height * r, left: innerWidth / 2 + rel.left * r, width: rel.width * r };
  } catch {
    return null;
  }
}

export function useAnchorBox(enabled: boolean, pathname: string) {
  const [box, setBox] = useState<Box | null>(null);

  useLayoutEffect(() => {
    const el = enabled ? document.querySelector<HTMLElement>("[data-nav-anchor]") : null;
    if (!el) {
      if (!enabled) return setBox(null);
      // no presets here: Control's box, kept up to date on resize
      const place = () => setBox(savedBox());
      place();
      window.addEventListener("resize", place);
      return () => window.removeEventListener("resize", place);
    }
    const update = () => {
      const r = el.getBoundingClientRect();
      // as wide and tall as one preset column / the presets block (the user)
      const grid = el.firstElementChild as HTMLElement | null;
      const preset = grid?.querySelector<HTMLElement>("button");
      const gap = grid ? parseFloat(getComputedStyle(grid).columnGap) || 0 : 0;
      const width = preset?.offsetWidth ?? 0;
      // left of the wheel, centered on it, as far from it as the wheel is from the presets (the user)
      const wheel = document.querySelector<HTMLElement>("[data-nav-left]")?.firstElementChild?.getBoundingClientRect();
      const next = wheel
        ? { top: wheel.top + (wheel.height - r.height) / 2, height: r.height, left: wheel.left - (r.left - wheel.right) - width, width }
        : { top: r.top, height: r.height, left: r.right + gap, width };
      if (next.width > 0) saveBox(next);
      setBox((b) => (b && (Object.keys(next) as (keyof typeof next)[]).every((k) => b[k] === next[k]) ? b : next));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    ro.observe(document.documentElement);
    // the page's enter animation moves the block without resizing it: measure again when it ends
    const events = ["scroll", "resize", "animationend", "transitionend"] as const;
    for (const e of events) window.addEventListener(e, update, { passive: true, capture: true });
    return () => {
      ro.disconnect();
      for (const e of events) window.removeEventListener(e, update, { capture: true });
    };
  }, [enabled, pathname]);

  return box;
}
