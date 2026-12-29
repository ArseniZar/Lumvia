import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router";
import { useAnchorBox } from "@/hooks/use-anchor-box";
import { useDragPill } from "@/hooks/use-drag-pill";
import { vibrate } from "@/lib/haptics";
import { TAB_ORDER, VT } from "@/lib/nav-transition";
import { LG, useMediaQuery } from "@/lib/use-media-query";
import { useDrivenIds } from "@/store/app-store";
import { useSelectedPower } from "@/store/panel-store";

/** Taps this soon after arriving on Control don't toggle (a quick double tap from another tab). */
const POWER_GUARD_MS = 500;

/**
 * The tab bar's state and decisions: which tab is active (a Settings page counts as Settings),
 * where the monitor's menu goes (useAnchorBox), its draggable highlight (useDragPill), and the
 * taps. Switching tabs replaces the history entry, so back (Telegram's too) doesn't walk the tabs.
 */
export function useTabBar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const wide = useMediaQuery(LG);
  const anchor = useAnchorBox(wide, pathname);
  const activeIndex = TAB_ORDER.findIndex((path) => pathname === path || (path !== "/" && pathname.startsWith(`${path}/`)));
  const go = (i: number) => navigate(TAB_ORDER[i], { ...VT, replace: true });
  const pill = useDragPill(wide, activeIndex, go);

  /** Whether tab i is drawn as the active one (on the monitor the highlight may be on its way). */
  const isActive = (i: number) => (wide ? i === pill.shown : i === activeIndex);
  const tap = (i: number) => {
    if (pill.consumeDrag()) return;
    if (i !== activeIndex) go(i);
  };
  /** The active item can be grabbed on the monitor. */
  const grab = (i: number) => (wide && i === activeIndex ? (pill.dragging ? "grabbing" : "grab") : null);

  return { wide, anchor, pill, isActive, tap, grab, goHome: () => go(TAB_ORDER.indexOf("/")) };
}

/**
 * Phones: the middle tab. Elsewhere it is the home tab (`onGo`); on Control it is the power
 * button for the driven devices. Taps right after arriving on Control are ignored.
 */
export function useHomePower(active: boolean, onGo: () => void) {
  const { on, toggle } = useSelectedPower(useDrivenIds());
  const arrived = useRef(0);
  useEffect(() => {
    if (active) arrived.current = Date.now();
  }, [active]);

  const tap = () => {
    if (!active) return onGo();
    if (Date.now() - arrived.current < POWER_GUARD_MS) return;
    vibrate(10);
    toggle();
  };
  const label = active ? (on ? "Turn off" : "Turn on") : "Control";
  return { on, label, tap };
}
