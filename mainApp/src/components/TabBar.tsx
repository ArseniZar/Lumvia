import { House, Power, Settings, type LucideIcon } from "lucide-react";
import { FireworkIcon } from "@/components/FireworkIcon";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { LG, useMediaQuery } from "@/lib/use-media-query";
import { vibrate } from "@/lib/haptics";
import { cn } from "@/lib/utils";
import { useDrivenIds } from "@/store/app-store";
import { useSelectedPower } from "@/store/panel-store";
import { VT } from "@/lib/nav-transition";

export const TABS: { path: string; label: string; icon: LucideIcon | typeof FireworkIcon }[] = [
  // home in the middle (the user)
  { path: "/effects", label: "Effects", icon: FireworkIcon },
  { path: "/", label: "Control", icon: House },
  { path: "/settings", label: "Settings", icon: Settings },
];

/**
 * Navigation between the main sections.
 * - Phones: a capsule of icons at the bottom, the active one bright with a short bar under it (the
 *   others have a dim one). It is the last item of the shell's column, not an overlay, so it never
 *   covers the controls; sticky keeps it in view while a long page scrolls. On Control the middle
 *   (home) button turns into the power button (the user: one-handed reach; tapping home on
 *   home did nothing anyway), see HomePowerButton.
 * - From lg: a desktop-style column of icons (the user: not the phone capsule turned on its side),
 *   rounded rect, the active item filled; no bars, no labels (title on hover). On Control it is
 *   as wide as one preset and as tall as the presets block, left of the wheel, centered on it, as
 *   far from it as the wheel is from the presets (`[data-nav-anchor]` = presets,
 *   `[data-nav-left]` = the wheel's column). Otherwise fixed at mid height left of the 48rem panel.
 * Switching tabs replaces the history entry, so back (Telegram's too) doesn't walk the tabs.
 */
export function TabBar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const wide = useMediaQuery(LG);
  const anchor = useAnchorBox(wide, pathname);
  const activeIndex = TABS.findIndex(({ path }) => pathname === path || (path !== "/" && pathname.startsWith(`${path}/`)));
  const pill = useDragPill(wide, activeIndex, (i) => navigate(TABS[i].path, { ...VT, replace: true }));

  return (
    <nav
      ref={pill.navRef}
      aria-label="Sections"
      style={anchor ? { top: anchor.top, height: anchor.height, left: anchor.left, right: "auto", width: anchor.width, translate: "none" } : undefined}
      className={cn(
        // its own view-transition group: it stays put while the screen slides
        "z-10 flex items-center gap-1 rounded-full [view-transition-name:tabbar] bg-card/80 p-1 ring-1 ring-border backdrop-blur-md",
        // phones: a bit wider than the custom slot, icons spread out (the user)
        "sticky bottom-[max(0.75rem,env(safe-area-inset-bottom))] mx-auto mt-6 w-full max-w-76 justify-between px-3",
        // lg: a column left of the panel (its left edge is at 50% - 24rem)
        "lg:fixed lg:top-1/2 lg:bottom-auto lg:touch-none lg:right-[calc(50%+26rem)] lg:m-0 lg:w-auto lg:-translate-y-1/2 lg:flex-col lg:items-stretch lg:rounded-2xl lg:p-1.5 xl:right-[calc(50%+28rem)]",
      )}
    >
      {/* lg: one highlight that slides between the items; the active one can be dragged onto another (the user) */}
      {wide && pill.box && (
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute rounded-xl bg-foreground/10",
            !pill.dragging && "transition-[top] duration-200 ease-out",
          )}
          style={pill.box}
        />
      )}
      {TABS.map(({ path, label, icon: Icon }, i) => {
        const active = wide ? i === pill.shown : i === activeIndex;
        if (path === "/" && !wide)
          return <HomePowerButton key={path} active={active} onGo={() => navigate(path, { ...VT, replace: true })} />;
        return (
          <button
            key={path}
            type="button"
            aria-label={label}
            title={label}
            aria-current={active ? "page" : undefined}
            {...(wide ? pill.itemProps(i) : {})}
            onClick={() => {
              if (pill.consumeDrag()) return;
              if (i !== activeIndex) navigate(path, { ...VT, replace: true });
            }}
            className={cn(
              "flex h-11 w-16 flex-col items-center justify-center gap-1 rounded-full transition-colors outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50",
              "lg:relative lg:size-11 lg:min-h-11 lg:w-full lg:flex-1 lg:rounded-xl",
              // while dragging, only the item under the highlight is bright (no hover)
              active ? "text-foreground" : cn("text-muted-foreground", !pill.dragging && "hover:text-foreground"),
              wide && i === activeIndex && (pill.dragging ? "cursor-grabbing" : "cursor-grab"),
            )}
          >
            <Icon className="size-6 lg:size-5" strokeWidth={1.75} />
            <span
              className={cn(
                "h-0.5 w-4 rounded-full transition-colors lg:hidden",
                active ? "bg-foreground" : "bg-muted-foreground/30",
              )}
            />
          </button>
        );
      })}
    </nav>
  );
}

/** Taps this soon after arriving on Control don't toggle (a quick double tap from another tab). */
const POWER_GUARD_MS = 500;

/**
 * Phones: the tab bar's middle button. Elsewhere it is the home tab; on Control it becomes the
 * power button, drawn like the other tabs (the user: a filled disc stood out of the bar): a thin
 * power icon over a short bar, both white when on and red when off (no tint in the light's color).
 * The house and power icons cross-fade.
 */
function HomePowerButton({ active, onGo }: { active: boolean; onGo: () => void }) {
  const { on, toggle } = useSelectedPower(useDrivenIds());
  const arrived = useRef(0);
  useEffect(() => {
    if (active) arrived.current = Date.now();
  }, [active]);

  // On Control: white = on, red = off (the user: no tint in the light's color)
  const state = active ? (on ? "text-foreground" : "text-destructive") : undefined;
  const label = active ? (on ? "Turn off" : "Turn on") : "Control";
  const fade = "absolute inset-0 m-auto size-6 transition-[opacity,scale] duration-200 ease-out";
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active ? on : undefined}
      aria-current={active ? "page" : undefined}
      onClick={() => {
        if (!active) return onGo();
        if (Date.now() - arrived.current < POWER_GUARD_MS) return;
        vibrate(10);
        toggle();
      }}
      className={cn(
        // wider than the other tabs: an easier target for power (the user)
        "flex h-11 w-24 flex-col items-center justify-center gap-1 rounded-full transition-colors outline-none select-none touch-manipulation focus-visible:ring-3 focus-visible:ring-ring/50",
        active ? "text-muted-foreground" : "text-muted-foreground hover:text-foreground",
      )}
    >
      <span className="relative size-6">
        <House className={cn(fade, active ? "scale-50 opacity-0" : "scale-100 opacity-100")} strokeWidth={1.75} />
        <Power
          className={cn(fade, "transition-[opacity,scale,color]", active ? "scale-100 opacity-100" : "scale-50 opacity-0", state)}
          strokeWidth={2}
        />
      </span>
      <span
        className={cn(
          "h-0.5 w-4 rounded-full transition-colors duration-200",
          active ? (on ? "bg-foreground" : "bg-destructive") : "bg-muted-foreground/30",
        )}
      />
    </button>
  );
}

/**
 * Where the desktop menu goes on a page with a `[data-nav-anchor]` block (the presets): its size
 * from the presets, its place by the wheel (see TabBar). Viewport coords, kept up to date; null when off.
 */
type Box = { top: number; height: number; left: number; width: number };

/**
 * lg: the active item's highlight as one element (`box`, nav-relative) that slides to the new
 * item on a click, and can be grabbed on the active item and dragged along the column: it
 * follows the pointer, the nearest item lights up (`shown`), and on release it snaps there and
 * that section opens. `consumeDrag()` tells the click that follows a drag to do nothing.
 */
function useDragPill(enabled: boolean, activeIndex: number, open: (index: number) => void) {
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

function useAnchorBox(enabled: boolean, pathname: string) {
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
