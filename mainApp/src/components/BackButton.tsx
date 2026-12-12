import { ChevronLeft } from "lucide-react";
import { useLocation, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { isTelegram } from "@/lib/telegram/mini-app";
import { cn } from "@/lib/utils";
import { VT } from "@/lib/nav-transition";

/**
 * "Back" at the top left of a screen opened from Settings (change token, add room, the phone's
 * Settings pages). Inside
 * Telegram its native BackButton does this (AppShell), so this one only shows in a browser.
 * Leaving changes nothing: the screens save only on success.
 */
export function BackButton({ fallback = "/" }: { fallback?: string }) {
  const navigate = useNavigate();
  const location = useLocation();
  if (isTelegram) return null;
  return (
    <Button
      type="button"
      variant="ghost"
      // opened straight from a link: no in-app history to go back to
      onClick={() => (location.key === "default" ? navigate(fallback, { ...VT, replace: true }) : navigate(-1))}
      className={cn(
        // phones: top left of the screen
        "absolute top-[max(1rem,env(safe-area-inset-top))] left-2 gap-1 pr-3 pl-1.5 text-muted-foreground",
        // monitor: the screen is centered by height, so the top left was far from it (the user):
        // a small capsule in the flow, just above the header, at the column's left edge
        "lg:static lg:h-8 lg:gap-0.5 lg:self-start lg:rounded-full lg:pr-3.5 lg:pl-2 lg:text-sm lg:ring-1 lg:ring-border lg:hover:text-foreground",
      )}
    >
      <ChevronLeft className="size-5 lg:size-4" />
      Back
    </Button>
  );
}

/** Screens opened from Settings get `{ returnTo: true }` in the history state. */
export const FROM_SETTINGS = { returnTo: true } as const;
export const isFromSettings = (state: unknown) => (state as { returnTo?: boolean } | null)?.returnTo === true;
