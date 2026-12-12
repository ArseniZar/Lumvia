import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isTelegram } from "@/lib/telegram/mini-app";
import { cn } from "@/lib/utils";
import { useBack } from "@/app/back";

/**
 * "Back" on a screen that has one (`useBack`: the first setup's steps, screens opened from
 * Settings, the phone's Settings pages); nothing elsewhere. Browser only: inside Telegram its
 * native BackButton does this (AppShell). Leaving changes nothing: the screens save only on success.
 *
 * Monitor: in the screen, a small capsule just above the header at the column's left edge (the
 * screen is centered by height, so the window's top left was far from it, the user).
 * Phones: not in the screen but in the shell (`PhoneBackButton`), so it stays on one spot on every
 * screen and doesn't slide with the screen transitions (the user: it jumped).
 */
export function BackButton() {
  const back = useBack();
  if (isTelegram || !back) return null;
  // Out of the flow (the user: the screens with Back sat lower than those without, e.g. token →
  // room jumped): a zero-height box where the header starts (-mb-6 cancels the screens' gap-6),
  // the capsule hangs above it.
  return (
    <div className="relative -mb-6 hidden h-0 self-stretch lg:block">
      <Button
        type="button"
        variant="ghost"
        onClick={back.go}
        className="absolute bottom-6 left-0 h-8 gap-0.5 rounded-full pr-3.5 pl-2 text-sm text-muted-foreground ring-1 ring-border hover:text-foreground"
      >
        <ChevronLeft className="size-4" />
        Back
      </Button>
    </div>
  );
}

/** Phones: the shell's Back, top left of the screen, the same spot everywhere (see BackButton). */
export function PhoneBackButton() {
  const back = useBack();
  if (isTelegram || !back) return null;
  return (
    <Button
      type="button"
      variant="ghost"
      onClick={back.go}
      className={cn(
        // a capsule with a thin ring, like Telegram's own buttons (the user)
        "absolute top-[max(1rem,env(safe-area-inset-top))] left-3 z-10 h-9 gap-0.5 rounded-full pr-3.5 pl-2 text-muted-foreground ring-1 ring-border lg:hidden",
        // stays put during the View Transition of the screen (like the tab bar)
        "[view-transition-name:back]",
      )}
    >
      <ChevronLeft className="size-5" />
      Back
    </Button>
  );
}

/** Screens opened from Settings get `{ returnTo: true }` in the history state. */
export const FROM_SETTINGS = { returnTo: true } as const;
export const isFromSettings = (state: unknown) => (state as { returnTo?: boolean } | null)?.returnTo === true;
