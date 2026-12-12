import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CircleHelp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Fade/slide out, then unmount. */
const OUT_MS = 200;
/** After the pointer leaves (or the finger lifts off) the card. */
const LINGER_MS = 1200;

/** Only one help card at a time: opening one closes the other. */
let closeOpen: (() => void) | null = null;

/**
 * (?) icon that shows a short explanation. Not a popover next to the icon any more (it jumped
 * around over the text, the user): a card drops in at the top of the screen, like a notice, and
 * goes away by itself. While a finger or the mouse is on it, it stays; it goes once released (the
 * user). Tapping (?) again, Escape or a tap elsewhere closes it at once.
 */
export function HelpPopover({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const held = useRef(false);
  const card = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  const close = () => {
    clearTimeout(timer.current);
    held.current = false;
    setLeaving(true);
    timer.current = window.setTimeout(() => {
      setOpen(false);
      setLeaving(false);
    }, OUT_MS);
  };
  /** Close after `ms`, unless a finger or the mouse is on the card. */
  const schedule = (ms: number) => {
    clearTimeout(timer.current);
    if (!held.current) timer.current = window.setTimeout(close, ms);
  };
  const show = () => {
    closeOpen?.();
    clearTimeout(timer.current);
    setLeaving(false);
    setOpen(true);
  };

  useEffect(() => {
    if (!open || leaving) return;
    closeOpen = close;
    // long enough to read: ~3 s plus a bit per word, at most 12 s
    const words = card.current?.textContent?.split(/\s+/).length ?? 10;
    schedule(Math.min(3000 + words * 250, 12000));
    const outside = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!card.current?.contains(t) && !button.current?.contains(t)) close();
    };
    const escape = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      if (closeOpen === close) closeOpen = null;
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, leaving]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const hold = () => {
    held.current = true;
    clearTimeout(timer.current);
  };
  const release = () => {
    held.current = false;
    schedule(LINGER_MS);
  };

  return (
    <>
      <Button
        ref={button}
        type="button"
        variant="ghost"
        size="icon-xs"
        className="text-muted-foreground"
        aria-label={title}
        aria-expanded={open && !leaving}
        onClick={() => (open && !leaving ? close() : show())}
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
