import { useEffect, useRef, useState } from "react";

/** Fade/slide out, then unmount. */
export const OUT_MS = 200;
/** After the pointer leaves (or the finger lifts off) the card. */
const LINGER_MS = 1200;

/** Only one help card at a time: opening one closes the other. */
let closeOpen: (() => void) | null = null;

/**
 * A help card's life (see HelpPopover): it opens from (?), goes by itself after ~3 s plus a bit
 * per word (at most 12 s), stays while a finger or the mouse is on it and goes 1.2 s after
 * release. Tapping (?) again, Escape or a tap elsewhere closes it at once. One card at a time.
 */
export function useHelpCard() {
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

  const shown = open && !leaving;
  return {
    open,
    leaving,
    shown,
    toggle: () => (shown ? close() : show()),
    card,
    button,
    hold: () => {
      held.current = true;
      clearTimeout(timer.current);
    },
    release: () => {
      held.current = false;
      schedule(LINGER_MS);
    },
  };
}
