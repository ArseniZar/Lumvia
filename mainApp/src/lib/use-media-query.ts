import { useSyncExternalStore } from "react";

/** True while the CSS media query matches (re-renders when that changes). */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
  );
}

/** Tailwind's `lg` breakpoint (64rem), where the control panel switches to two columns. */
export const LG = "(min-width: 64rem)";
