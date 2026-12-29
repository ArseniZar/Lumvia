import { useRef, useState } from "react";
import { parseHex } from "@/lib/color";

/** Taps in a row (each within TAP_GAP_MS of the last) that open the hidden hex field. */
const TAPS_TO_EDIT = 10;
const TAP_GAP_MS = 600;

/**
 * The custom slot's hidden hex field (the user's idea): ten quick taps open it. Only hex digits
 * (at most six; `#` is shown, not typed); Enter applies 3 or 6 digits, otherwise it turns red and
 * stays; Escape or leaving the field cancels. Every tap also selects the slot.
 */
export function useHexEdit({ hex, onSelect, onChange }: { hex: string; onSelect: () => void; onChange: (hex: string) => void }) {
  const taps = useRef({ count: 0, last: 0 });
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);

  const close = () => {
    setDraft(null);
    setInvalid(false);
  };

  return {
    editing: draft !== null,
    draft: draft ?? "",
    invalid,
    tap: () => {
      onSelect();
      const now = Date.now();
      const t = taps.current;
      t.count = now - t.last <= TAP_GAP_MS ? t.count + 1 : 1;
      t.last = now;
      if (t.count >= TAPS_TO_EDIT) {
        t.count = 0;
        setDraft(hex.slice(1));
      }
    },
    change: (text: string) => {
      setDraft(text.replace(/[^0-9a-f]/gi, "").slice(0, 6).toLowerCase());
      setInvalid(false);
    },
    submit: () => {
      const parsed = parseHex(draft ?? "");
      if (!parsed) return setInvalid(true);
      onChange(parsed);
      close();
    },
    cancel: close,
  };
}
