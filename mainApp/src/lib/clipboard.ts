import { webApp } from "@/lib/telegram/mini-app";

/** Copies text. The Clipboard API needs a secure context (an http LAN dev URL is not), so the
 * old execCommand path is the fallback. Resolves false if neither worked. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

/** Telegram's reader answers only some bots (attachment menu); others may get no answer at all. */
const TELEGRAM_READ_MS = 1500;
/** iOS shows a small "Paste" bubble and the read waits for it; if no bubble shows (seen on the
 *  user's iPhone: the button did nothing at all), it would wait forever. */
const API_READ_MS = 5000;

/**
 * Reads text from the clipboard, for a Paste button (the user: holding the token field for the
 * system Paste menu was too fiddly in Telegram). Must run in the tap itself. The Clipboard API
 * first (iOS shows its own small "Paste" bubble to confirm); Telegram's own reader if that fails.
 * `text` null: nothing read, `reason` says why (shown in dev).
 */
export async function readText(late?: (text: string) => void): Promise<{ text: string | null; reason?: string }> {
  let reason = "no clipboard API (needs https)";
  if (window.isSecureContext && navigator.clipboard?.readText) {
    try {
      const read = navigator.clipboard.readText();
      let timedOut = false;
      const text = await Promise.race([
        read,
        new Promise<null>((resolve) =>
          setTimeout(() => {
            timedOut = true;
            resolve(null);
          }, API_READ_MS),
        ),
      ]);
      if (text) return { text };
      if (timedOut) {
        // the bubble may still be tapped later: then the text still arrives
        read.then((t) => t && late?.(t)).catch(() => {});
        return { text: null, reason: "no answer from the clipboard (timeout)" };
      }
      reason = "clipboard is empty";
    } catch (err) {
      reason = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    }
  }
  const app = webApp;
  if (!app?.isVersionAtLeast("6.4")) return { text: null, reason };
  const text = await new Promise<string | null>((resolve) => {
    const timer = setTimeout(() => resolve(null), TELEGRAM_READ_MS);
    app.readTextFromClipboard((t) => {
      clearTimeout(timer);
      resolve(t || null);
    });
  });
  return text ? { text } : { text: null, reason: `${reason}; Telegram: no answer` };
}
