import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useLongPress } from "../hooks/use-long-press";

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
  popped,
  hideOnPhone,
  className,
}: {
  children?: ReactNode;
  presets: string[];
  selected: number | null;
  onPick: (index: number) => void;
  onSave: (index: number) => void;
  /** The preset just saved: it replays its pop (`n` changes on every save). */
  popped: { index: number; n: number } | null;
  /** Phones: no presets at all, only the custom slot (Settings → Presets off). */
  hideOnPhone?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("grid grid-cols-5 gap-x-4 gap-y-5 lg:auto-rows-fr lg:grid-cols-3 lg:gap-5", className)}>
      {presets.map((hex, i) => (
        <Swatch
          // a new key on save: the saved swatch remounts and replays its pop
          key={popped?.index === i ? `${i}-${popped.n}` : i}
          hex={hex}
          index={i}
          selected={selected === i}
          className={hideOnPhone || i >= PHONE_PRESETS ? "max-lg:hidden" : undefined}
          popped={popped?.index === i}
          onTap={() => onPick(i)}
          onLongPress={() => onSave(i)}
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
  const press = useLongPress({ onTap, onLongPress });

  return (
    <button
      type="button"
      aria-label={`Preset ${index + 1} (${hex}). Hold to save the current color`}
      aria-pressed={selected}
      {...press}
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
