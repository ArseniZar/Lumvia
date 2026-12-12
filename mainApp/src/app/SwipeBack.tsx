import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router";
import type { Back } from "@/app/back";
import { UnderContext } from "@/app/under-context";
import { skipNextTransition } from "@/lib/nav-transition";
import { ControlScreen } from "@/screens/control/ControlScreen";
import { EffectsScreen } from "@/screens/effects/EffectsScreen";
import { TokenScreen } from "@/screens/onboarding/TokenScreen";
import { AddRoomScreen } from "@/screens/rooms/AddRoomScreen";
import { SettingsScreen } from "@/screens/settings/SettingsScreen";

/** The screens Back can lead to (app/back.ts, the tabs' Back in Telegram). */
const SCREENS: Record<string, () => ReactNode> = {
  "/": () => <ControlScreen />,
  "/effects": () => <EffectsScreen />,
  "/settings": () => <SettingsScreen />,
  "/settings/token": () => <SettingsScreen page="token" />,
  "/settings/rooms": () => <SettingsScreen page="rooms" />,
  "/settings/devices": () => <SettingsScreen page="devices" />,
  "/setup/token": () => <TokenScreen />,
  "/setup/room": () => <AddRoomScreen />,
};

/** A swipe starts only this close to the left edge (px), like iOS. */
const EDGE = 28;
/** Released past this share of the width, or faster than FLICK px/ms: go back. */
const DISTANCE = 0.35;
const FLICK = 0.3;
/** The screen under starts this share of the width to the left and slides in with the finger. */
const PARALLAX = 0.3;
const DIM = 0.25;
/** The finish (or spring back) after release; 250 felt slow (the user). */
const SETTLE_MS = 180;

/**
 * iOS-style swipe back (the user): from the left edge the screen follows the finger to the right,
 * the screen it goes back to shows under it (shifted left, dimmed); released far or fast enough it
 * goes back, otherwise it springs back. Then the navigation runs without its own transition.
 * Only where there's no system gesture for it: Telegram on iOS (Safari and Android have their own).
 * `back`: where Back leads from here (null: no swipe, e.g. on Control).
 */
export function SwipeBack({ back, enabled, children }: { back: Back | null; enabled: boolean; children: ReactNode }) {
  const page = useRef<HTMLDivElement>(null);
  const under = useRef<HTMLDivElement>(null);
  const dim = useRef<HTMLDivElement>(null);
  const [underPath, setUnderPath] = useState<string | null>(null);
  /** Current offset, for the first render of the screen under (it must not reset the page). */
  const offset = useRef(0);
  const backRef = useRef(back);
  backRef.current = back;
  const { pathname } = useLocation();
  const canSwipe = enabled && !!back && back.target in SCREENS;

  const place = (dx: number, animate: boolean) => {
    offset.current = dx;
    const w = window.innerWidth;
    const t = animate ? `transform ${SETTLE_MS}ms cubic-bezier(0.2, 0.8, 0.2, 1)` : "none";
    if (page.current) {
      page.current.style.transition = t;
      page.current.style.transform = dx ? `translateX(${dx}px)` : "";
    }
    if (under.current) {
      under.current.style.transition = t;
      under.current.style.transform = `translateX(${-PARALLAX * (w - dx)}px)`;
    }
    if (dim.current) {
      dim.current.style.transition = animate ? `opacity ${SETTLE_MS}ms` : "none";
      dim.current.style.opacity = String(DIM * (1 - dx / w));
    }
  };

  /** While a swipe may happen: GPU layers for both screens, no backdrop blur (globals.css,
   *  html.swiping: the tab bar re-blurred the moving screen on every frame, a visible lag). */
  const swiping = (on: boolean) => {
    document.documentElement.classList.toggle("swiping", on);
    for (const el of [page.current, under.current]) if (el) el.style.willChange = on ? "transform" : "";
  };

  // after the navigation the new screen is in place: drop the offset and the screen under
  useLayoutEffect(() => {
    place(0, false);
    swiping(false);
    setUnderPath(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // the screen under mounts on the first move; put it at its start position right away
  useLayoutEffect(() => {
    if (underPath && under.current) {
      under.current.style.willChange = "transform";
      place(offset.current, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [underPath]);

  useEffect(() => {
    if (!canSwipe) return;
    let start: { x: number; y: number } | null = null;
    let active = false;
    let dx = 0;
    let last = { x: 0, t: 0 };
    let speed = 0;
    let frame = 0;
    const cancelFrame = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    const onStart = (e: TouchEvent) => {
      const t = e.touches[0];
      if (e.touches.length !== 1 || t.clientX > EDGE) return;
      start = { x: t.clientX, y: t.clientY };
      active = false;
      dx = 0;
      speed = 0;
      last = { x: t.clientX, t: e.timeStamp };
      // render the screen under now, before the finger moves (mounting it on the first move made
      // the start of the swipe stutter); it stays hidden under the page until then
      setUnderPath(backRef.current?.target ?? null);
      swiping(true);
    };
    const onMove = (e: TouchEvent) => {
      if (!start) return;
      const t = e.touches[0];
      const x = t.clientX - start.x;
      const y = t.clientY - start.y;
      if (!active) {
        // mostly vertical: a scroll, not a swipe
        if (Math.abs(y) > 10 && Math.abs(y) > Math.abs(x)) {
          start = null;
          swiping(false);
          setUnderPath(null);
          return;
        }
        if (x < 10 || x < Math.abs(y) * 1.2) return;
        active = true;
      }
      e.preventDefault();
      dx = Math.max(0, x);
      speed = (t.clientX - last.x) / Math.max(1, e.timeStamp - last.t);
      last = { x: t.clientX, t: e.timeStamp };
      // at most once a frame
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          place(dx, false);
        });
    };
    const onEnd = () => {
      if (!start) return;
      const was = active;
      start = null;
      active = false;
      cancelFrame();
      if (!was) {
        swiping(false);
        setUnderPath(null);
        return;
      }
      const done = dx > window.innerWidth * DISTANCE || speed > FLICK;
      place(done ? window.innerWidth : 0, true);
      setTimeout(() => {
        if (done) {
          skipNextTransition();
          backRef.current?.go();
        } else {
          place(0, false);
          swiping(false);
          setUnderPath(null);
        }
      }, SETTLE_MS);
    };

    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchmove", onMove, { passive: false });
    document.addEventListener("touchend", onEnd);
    document.addEventListener("touchcancel", onEnd);
    return () => {
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchmove", onMove);
      document.removeEventListener("touchend", onEnd);
      document.removeEventListener("touchcancel", onEnd);
    };
  }, [canSwipe]);

  return (
    // -mx-4/px-4 and -mt/pt (the shell's padding): the screens span the whole width and reach the
    // top, so the moving screen is the whole screen
    <div className="relative -mx-4 -mt-[max(1.5rem,var(--safe-top))] flex flex-1 flex-col">
      {underPath && (
        <div ref={under} aria-hidden inert className="pointer-events-none absolute inset-0 flex flex-col px-4 pt-[max(1.5rem,var(--safe-top))]">
          <UnderContext.Provider value={true}>{SCREENS[underPath]?.()}</UnderContext.Provider>
          <div ref={dim} className="absolute inset-0 bg-black" style={{ opacity: DIM }} />
        </div>
      )}
      <div
        ref={page}
        className={
          "relative flex flex-1 flex-col px-4 pt-[max(1.5rem,var(--safe-top))] " +
          (underPath ? "bg-background shadow-[-0.5rem_0_1.5rem_rgb(0_0_0/0.35)]" : "")
        }
      >
        {children}
      </div>
    </div>
  );
}
