import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { CircleHelp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useHelpCard } from "@/hooks/use-help-card";
import { cn } from "@/lib/utils";

/**
 * (?) icon that shows a short explanation. Not a popover next to the icon any more (it jumped
 * around over the text, the user): a card drops in at the top of the screen, like a notice, and
 * goes away by itself. While a finger or the mouse is on it, it stays; it goes once released (the
 * user). Tapping (?) again, Escape or a tap elsewhere closes it at once.
 */
export function HelpPopover({ title, children }: { title: string; children: ReactNode }) {
  const { open, leaving, shown, toggle, card, button, hold, release } = useHelpCard();

  return (
    <>
      <Button
        ref={button}
        type="button"
        variant="ghost"
        size="icon-xs"
        className="text-muted-foreground"
        aria-label={title}
        aria-expanded={shown}
        onClick={toggle}
      >
        <CircleHelp />
      </Button>
      {open &&
        createPortal(
          <div className="pointer-events-none top-overlay fixed inset-x-0 z-30 flex justify-center px-4">
            <div
              ref={card}
              role="note"
              aria-label={title}
              onPointerEnter={(e) => e.pointerType === "mouse" && hold()}
              onPointerLeave={(e) => e.pointerType === "mouse" && release()}
              onPointerDown={(e) => e.pointerType !== "mouse" && hold()}
              onPointerUp={(e) => e.pointerType !== "mouse" && release()}
              onPointerCancel={release}
              className={cn(
                "pointer-events-auto rounded-2xl bg-popover/95 shadow-lg ring-1 ring-border backdrop-blur-md",
                "w-[min(22rem,100%)] p-4 text-sm transition-[opacity,translate] ease-out motion-reduce:transition-none",
                leaving ? "-translate-y-2 opacity-0 duration-200" : "animate-in duration-200 fade-in slide-in-from-top-2",
              )}
            >
              <p className="font-medium">{title}</p>
              <div className="mt-1 text-muted-foreground">{children}</div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
