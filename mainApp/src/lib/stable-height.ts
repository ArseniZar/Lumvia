import { webApp } from "@/lib/telegram/mini-app";

/**
 * The app's height inside Telegram (--app-h, the shell's min-height). Telegram only (main.tsx):
 * in iOS Safari following the keyboard pushed the page under the status bar (the user), so
 * browsers keep the plain 100dvh shell.
 *
 * The screens center their content by height, so every height change moves them:
 * - Following every resize (100dvh / visualViewport) jerked the page while the keyboard slid in:
 *   Telegram resizes the webview step by step during the animation (the user). So the height is
 *   Telegram's `viewportStableHeight`, taken only when it reports a stable state (after gestures
 *   and animations).
 * - A long press in the token field, for Paste, changed the height a little (the password bar over
 *   the keyboard): the field moved ~1.5rem and iOS closed the Paste menu (the user's video). So
 *   while a field has focus, changes smaller than the keyboard are ignored.
 */

/** Smaller changes than this while typing are bars over the keyboard, not the keyboard itself. */
const KEYBOARD_PX = 120;

function typing() {
  const el = document.activeElement;
  return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;
}

export function initStableHeight() {
  const app = webApp;
  if (!app) return;
  const root = document.documentElement;
  let current = 0;
  const update = () => {
    const h = Math.round(app.viewportStableHeight);
    if (!h || h === current || (typing() && Math.abs(h - current) < KEYBOARD_PX)) return;
    current = h;
    root.style.setProperty("--app-h", `${h}px`);
  };
  update();
  app.onEvent("viewportChanged", ({ isStateStable }) => {
    if (isStateStable) update();
  });
  // focus left a field: a small change ignored while typing may still be pending
  document.addEventListener("focusout", () => setTimeout(update, 300));
}
