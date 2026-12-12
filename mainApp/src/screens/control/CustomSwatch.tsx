import { useRef, useState } from "react";
import { parseHex } from "@/lib/color";
import { cn } from "@/lib/utils";

/** Taps in a row (each within TAP_GAP_MS of the last) that open the hidden hex field. */
const TAPS_TO_EDIT = 10;
const TAP_GAP_MS = 600;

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
  onSelect,
  onChange,
  className,
}: {
  hex: string;
  textColor: string;
  /** The slot is the active color (not a preset): it gets a ring. */
  selected: boolean;
  /** A tap makes the slot's color the active one. */
  onSelect: () => void;
  onChange: (hex: string) => void;
  className?: string;
}) {
  const taps = useRef({ count: 0, last: 0 });
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);

  const tap = () => {
    onSelect();
    const now = Date.now();
    const t = taps.current;
    t.count = now - t.last <= TAP_GAP_MS ? t.count + 1 : 1;
    t.last = now;
    if (t.count >= TAPS_TO_EDIT) {
      t.count = 0;
      setDraft(hex.slice(1));
    }
  };

  const close = () => {
    setDraft(null);
    setInvalid(false);
  };

  const base = cn(
    "flex h-8 w-full items-center justify-center rounded-xl text-sm font-semibold touch-manipulation lg:h-auto lg:rounded-2xl",
    className,
  );

  if (draft === null) {
    return (
      <button
        type="button"
        onClick={tap}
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
    <label className={cn(base, "bg-card ring-1 ring-border", invalid && "ring-2 ring-destructive")}>
      <span aria-hidden>#</span>
      <input
        autoFocus
        aria-label="Hex color"
        aria-invalid={invalid}
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value.replace(/[^0-9a-f]/gi, "").slice(0, 6).toLowerCase());
          setInvalid(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") close();
          if (e.key !== "Enter") return;
          const parsed = parseHex(draft);
          if (!parsed) return setInvalid(true);
          onChange(parsed);
          close();
        }}
        onBlur={close}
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
