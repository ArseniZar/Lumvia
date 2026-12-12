// Telegram Mini App bridge (telegram-web-app.js: BackButton, haptics, the user's name, expand).
// The script is loaded only when the page was opened from Telegram (the user: a browser shouldn't
// wait for telegram.org, which may be slow or blocked, for something it doesn't use).
import type { WebApp } from "telegram-web-app";

const SCRIPT = "https://telegram.org/js/telegram-web-app.js";
/** Give up on the script after this long and start as a plain web page. */
const LOAD_TIMEOUT_MS = 8000;

/** Set by initMiniApp(); null in a browser (live bindings: importers see the value once set). */
export let webApp: WebApp | null = null;
export let isTelegram = false;
/** First name of the Telegram user who opened the Mini App; null in a browser. */
export let telegramFirstName: string | null = null;
/** Telegram on iPhone/iPad: its Close / ⋯ float over the page, and there is no system back swipe. */
export let isTelegramIOS = false;

/**
 * Opened from Telegram? Telegram puts launch params in the URL hash (#tgWebAppData=…). After a
 * reload inside Telegram the hash is the router's again, but the script has saved the params to
 * sessionStorage under "__telegram__initParams".
 */
function launchedFromTelegram() {
  if (window.location.hash.includes("tgWebAppData")) return true;
  try {
    return sessionStorage.getItem("__telegram__initParams") !== null;
  } catch {
    return false;
  }
}

function loadScript() {
  return new Promise<void>((resolve) => {
    const script = document.createElement("script");
    script.src = SCRIPT;
    const done = () => {
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(done, LOAD_TIMEOUT_MS);
    script.onload = done;
    script.onerror = done; // no script: carry on as a web page
    document.head.append(script);
  });
}

/**
 * Call once before the router is created (main.tsx). Inside Telegram: loads telegram-web-app.js
 * (it reads the launch params from the hash and saves them), then gives the hash back to the
 * hash router (#/), then tells Telegram the app is ready. In a browser: returns at once.
 */
export async function initMiniApp() {
  if (!launchedFromTelegram()) return;
  await loadScript();
  if (window.location.hash.startsWith("#tgWebApp")) {
    history.replaceState(null, "", window.location.pathname + window.location.search + "#/");
  }
  const app = window.Telegram?.WebApp;
  if (!app?.initData) return;
  webApp = app;
  isTelegram = true;
  telegramFirstName = app.initDataUnsafe.user?.first_name ?? null;
  app.ready();
  app.expand();
  // A press-and-hold (e.g. for Paste in the token field) dragged the whole Mini App sheet a bit
  // and it sprang back on release (the user, iOS). Telegram's swipe-down-to-close/minimize is
  // what moves it: turn it off (the app closes with Telegram's own Close button instead).
  if (app.isVersionAtLeast("7.7")) app.disableVerticalSwipes();
  // no rubber-band bounce of the page inside Telegram (globals.css, html.tg)
  document.documentElement.classList.add("tg");
  // iOS: Telegram's Close / ⋯ buttons float over the top of the page (globals.css, --safe-top)
  if (app.platform === "ios") {
    isTelegramIOS = true;
    document.documentElement.classList.add("tg-ios");
  }
}

/** Opens a t.me link: inside Telegram without leaving the app, otherwise in a new tab. */
export function openTelegramLink(url: string) {
  if (webApp) webApp.openTelegramLink(url);
  else window.open(url, "_blank", "noopener");
}
