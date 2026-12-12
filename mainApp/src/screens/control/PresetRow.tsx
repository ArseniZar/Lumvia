import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import { vibrate } from "@/lib/haptics";
import { cn } from "@/lib/utils";

const LONG_PRESS_MS = 500;
/** Phones show this many presets in their single row; the rest appear from lg. */
export const PHONE_PRESETS = 5;

/** How many presets are on screen: all on the monitor; on phones 5, or none when they're off. */
export const visiblePresets = (wide: boolean, phonePresets: boolean) =>
  wide ? Infinity : phonePresets ? PHONE_PRESETS : 0;

/**
 * Which slot a device's color (from `state`) goes to (for the sync, still to build): the shown
 * preset with that color, else custom. Hidden presets never match (the user: with presets off,
 * the color goes straight to custom).
 */
export function slotForColor(hex: string, presets: string[], shown: number): number | "custom" {
  const i = presets.findIndex((p, k) => k < shown && p.toLowerCase() === hex.toLowerCase());
  return i >= 0 ? i : "custom";
}
/** A finger that moves this far (px) is scrolling, not pressing. */
const MOVE_TOLERANCE = 10;

/**
 * The color slots. Phones: the custom slot (`children`) on top, the first five presets in one
 * row under it (the sixth is monitor-only). From lg: a three-column grid, the presets as squares in two rows of three, the
 * custom slot as a full-width row below them. Phones: low rounded bars; from lg: squares. A tap applies a
 * preset; a long press saves the current color into it (it pops to confirm). The selected slot
 * glows and lifts.
 */
export function PresetRow({
  children,
  presets,
  selected,
  onPick,
  onSave,
  hideOnPhone,
  className,
}: {
  children?: ReactNode;
  presets: string[];
  selected: number | null;
  onPick: (index: number) => void;
  onSave: (index: number) => void;
  /** Phones: no presets at all, only the custom slot (Settings → Presets off). */
  hideOnPhone?: boolean;
  className?: string;
}) {
  // bumped on save, so the saved swatch remounts and replays its pop
  const [saved, setSaved] = useState<{ index: number; n: number } | null>(null);
  const save = (i: number) => {
    onSave(i);
    setSaved((s) => ({ index: i, n: (s?.n ?? 0) + 1 }));
    vibrate(15);
  };

  return (
    <div className={cn("grid grid-cols-5 gap-x-4 gap-y-5 lg:auto-rows-fr lg:grid-cols-3 lg:gap-5", className)}>
      {presets.map((hex, i) => (
        <Swatch
          key={saved?.index === i ? `${i}-${saved.n}` : i}
          hex={hex}
          index={i}
          selected={selected === i}
          className={hideOnPhone || i >= PHONE_PRESETS ? "max-lg:hidden" : undefined}
          popped={saved?.index === i}
          onTap={() => onPick(i)}
          onLongPress={() => save(i)}
        />
      ))}
      {children}
    </div>
  );
}

function Swatch(props: {
  className?: string;
  hex: string;
  index: number;
  selected: boolean;
  popped: boolean;
  onTap: () => void;
  onLongPress: () => void;
}) {
  const { className, hex, index, selected, popped, onTap, onLongPress } = props;
  const press = useRef<{ timer: number; x: number; y: number; long: boolean } | null>(null);

  const cancel = () => {
    if (press.current) clearTimeout(press.current.timer);
  };
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    cancel();
    const p = { x: e.clientX, y: e.clientY, long: false, timer: 0 };
    p.timer = window.setTimeout(() => {
      p.long = true;
      onLongPress();
    }, LONG_PRESS_MS);
    press.current = p;
  };
  const move = (e: PointerEvent) => {
    const p = press.current;
    if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > MOVE_TOLERANCE) cancel();
  };

  return (
    <button
      type="button"
      aria-label={`Preset ${index + 1} (${hex}). Hold to save the current color`}
      aria-pressed={selected}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      // a long press already did its job; the click that follows it is not a tap
      onClick={() => {
        if (!press.current?.long) onTap();
        press.current = null;
      }}
      onContextMenu={(e) => e.preventDefault()}
      className={cn(
        "h-7 rounded-xl ring-1 lg:aspect-square lg:h-auto lg:rounded-2xl ring-border transition-[box-shadow,translate,scale] duration-150 ease-out outline-none select-none touch-manipulation [-webkit-touch-callout:none] focus-visible:ring-3 focus-visible:ring-ring",
        // the active slot glows softly and lifts a little (like the old app), no outline
        selected && "-translate-y-1 scale-110 lg:scale-105 shadow-[0_0_1rem_0.125rem_color-mix(in_oklab,var(--foreground)_40%,transparent)]",
        popped && "animate-pop",
        className,
      )}
      style={{ background: hex }}
    />
  );
}
