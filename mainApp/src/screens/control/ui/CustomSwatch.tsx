import { cn } from "@/lib/utils";
import type { useHexEdit } from "../hooks/use-hex-edit";

/**
 * The custom slot: a pill in the resulting color with its hex on it, read-only. Hidden option:
 * ten quick taps turn it into a hex field in place. Only hex digits can be typed (at most six;
 * `#` is shown, not typed); Enter applies 3 or 6 digits, otherwise the field turns red and stays.
 * Escape or leaving the field cancels.
 */
export function CustomSwatch({
  hex,
  textColor,
  selected,
  edit,
  className,
}: {
  hex: string;
  textColor: string;
  /** The slot is the active color (not a preset): it gets a ring. */
  selected: boolean;
  /** Taps and the hidden hex field (useHexEdit). */
  edit: ReturnType<typeof useHexEdit>;
  className?: string;
}) {
  const base = cn(
    "flex h-8 w-full items-center justify-center rounded-xl text-sm font-semibold touch-manipulation lg:h-auto lg:rounded-2xl",
    className,
  );

  if (!edit.editing) {
    return (
      <button
        type="button"
        onClick={edit.tap}
        aria-pressed={selected}
        aria-label={`Custom color ${hex}`}
        className={cn(
          base,
          "transition-[box-shadow,translate,scale] duration-150 ease-out outline-none select-none focus-visible:ring-3 focus-visible:ring-ring",
          selected && "-translate-y-1 scale-105 shadow-[0_0_1rem_0.125rem_color-mix(in_oklab,var(--foreground)_40%,transparent)]",
        )}
        style={{ background: hex, color: textColor }}
      >
        {hex}
      </button>
    );
  }

  return (
    <label className={cn(base, "bg-card ring-1 ring-border", edit.invalid && "ring-2 ring-destructive")}>
      <span aria-hidden>#</span>
      <input
        autoFocus
        aria-label="Hex color"
        aria-invalid={edit.invalid}
        value={edit.draft}
        onChange={(e) => edit.change(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") edit.cancel();
          if (e.key === "Enter") edit.submit();
        }}
        onBlur={edit.cancel}
        size={6}
        spellCheck={false}
        autoComplete="off"
        autoCapitalize="off"
        enterKeyHint="done"
        placeholder="rrggbb"
        className="w-[7ch] bg-transparent tabular-nums outline-none placeholder:text-muted-foreground placeholder:font-normal"
      />
    </label>
  );
}
