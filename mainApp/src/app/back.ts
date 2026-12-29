import { useLocation, useNavigate } from "react-router";
import { isTelegram } from "@/lib/telegram/mini-app";
import { VT } from "@/lib/nav-transition";
import { useAppStore } from "@/store/app-store";

/**
 * Where Back leads from a screen, or null for none. Fixed parents, not just browser history:
 * the first setup can be resumed after a reload (no history then) and still go back step by
 * step (the user: token ← room ← find devices).
 */
function parentOf(path: string, fromSettings: boolean, setupDone: boolean): string | null {
  if (fromSettings) return "/settings";
  if (!setupDone && path === "/setup/room") return "/setup/token";
  if (!setupDone && path === "/setup/devices") return "/setup/room";
  if (path.startsWith("/settings/")) return "/settings";
  return null;
}

/**
 * Back for the current screen (the browser's Back button and Telegram's native one), or null.
 * With an in-app page behind (React Router's history index) it goes back to it; otherwise
 * (opened from a link, resumed after a reload) it replaces this screen with the parent.
 */
export type Back = { target: string; go: () => void };

/** Pathname of each history entry this session, by React Router's history index: with a page
 * behind, Back's target is that page (not the fixed parent), so the swipe-back gesture shows the
 * right screen underneath (the user: Settings → Rooms → Add room swiped to the Settings list
 * first, then jumped to Rooms). Filled by the router (router.tsx). */
const paths: string[] = [];
export function rememberPath(path: string) {
  const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
  paths[idx] = path;
}

export function useBack(): Back | null {
  const location = useLocation();
  const navigate = useNavigate();
  const setupDone = useAppStore((s) => s.setupDone);
  const parent = parentOf(location.pathname, isFromSettings(location.state), setupDone);
  if (!parent) return null;
  const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
  const target = (idx > 0 && paths[idx - 1]) || parent;
  return {
    target,
    go: () => {
      if (idx > 0) navigate(-1);
      else navigate(parent, { ...VT, replace: true });
    },
  };
}

/** Screens opened from Settings get `{ returnTo: true }` in the history state. */
export const FROM_SETTINGS = { returnTo: true } as const;
export const isFromSettings = (state: unknown) => (state as { returnTo?: boolean } | null)?.returnTo === true;

/** Back for the page's own Back button: none inside Telegram, whose native one does it (AppShell). */
export function useBrowserBack() {
  const back = useBack();
  return isTelegram ? null : back;
}
