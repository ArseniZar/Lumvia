import { LG } from "@/lib/use-media-query";

// Screen transitions (View Transition API through React Router's `viewTransition` option; no
// library). Browsers without it just switch instantly. The direction is decided here from where
// the navigation goes and is put on <html data-nav>, which globals.css turns into the animation:
// - between tabs: toward the tab's side; phones horizontally (the tab bar is a row), the monitor
//   vertically (its menu is a column)
// - deeper (a pushed screen) slides in from the right, going back slides it out to the right
// - same screen (e.g. the device picker's ?pick, the monitor's Settings pages): no animation

export type NavDirection = "left" | "right" | "up" | "down" | "forward" | "back" | "fade" | "none";

/** The tabs' paths in their order (home in the middle, the user). TabBar draws them. */
export const TAB_ORDER = ["/effects", "/", "/settings"];

function tabIndex(path: string, wide: boolean) {
  const i = TAB_ORDER.indexOf(path);
  if (i >= 0) return i;
  // the monitor shows the Settings pages beside its list: still the Settings tab
  return wide && path.startsWith("/settings/") ? TAB_ORDER.indexOf("/settings") : -1;
}

export function navDirection(from: string, to: string, pop: boolean): NavDirection {
  if (from === to) return "none";
  // Welcome has faded itself out already (WelcomeScreen): the next screen only fades in
  if (from === "/welcome") return "fade";
  const wide = matchMedia(LG).matches;
  const a = tabIndex(from, wide);
  const b = tabIndex(to, wide);
  if (a >= 0 && b >= 0) {
    if (a === b) return "none";
    if (wide) return b > a ? "down" : "up";
    return b > a ? "right" : "left";
  }
  return pop ? "back" : "forward";
}

/** iPhone/iPad (Safari and Telegram's webview are both WebKit there): View Transitions flashed
 * instead of animating (the user), so iOS gets an enter-only CSS animation instead (AppShell). */
const isIOS =
  typeof navigator !== "undefined" &&
  (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

/** Native View Transitions: everywhere they exist, except iOS. */
export const nativeTransitions = !isIOS && typeof document !== "undefined" && "startViewTransition" in document;

/** Pass to navigate() for an animated switch (empty where the CSS fallback animates). */
export const VT: { viewTransition?: true } = nativeTransitions ? { viewTransition: true } : {};

/** Fallback (iOS): the class that slides the new screen in, from html[data-nav]; none on first load. */
export function enterClass() {
  const dir = typeof document !== "undefined" ? document.documentElement.dataset.nav : undefined;
  return dir && dir !== "none" ? `screen-enter-${dir}` : "";
}

/** The next navigation shows no transition: the swipe-back gesture has already moved the screens
 * (app/SwipeBack.tsx). Read once by the router's direction subscriber. */
let skipNext = false;
export function skipNextTransition() {
  skipNext = true;
}
export function takeSkipTransition() {
  const skip = skipNext;
  skipNext = false;
  return skip;
}
