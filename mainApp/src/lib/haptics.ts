import { webApp } from "@/lib/telegram/mini-app";
import { useAppStore } from "@/store/app-store";

/** A short tap on a press, unless turned off in Settings. Inside Telegram it uses the app's own
 * HapticFeedback (works on iOS and Android); in a browser navigator.vibrate, which only Android
 * has (Safari has no vibration API). `ms` ≥ 15 is a stronger tap. */
export function vibrate(ms: number) {
  if (!useAppStore.getState().vibration) return;
  if (webApp?.isVersionAtLeast("6.1")) webApp.HapticFeedback.impactOccurred(ms >= 15 ? "medium" : "light");
  else navigator.vibrate?.(ms);
}
