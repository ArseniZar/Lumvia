import { useState, type RefObject } from "react";
import { ClipboardPaste, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { readText } from "@/lib/clipboard";

/** The frame of a field with a button in it (token, channel): drawn by a wrapper, see FIELD_INPUT.
 *  The side padding is the wrapper's (pl-4; on the right the button, or pr-4 without one). */
export const FIELD_FRAME =
  "flex h-11 items-center gap-2 rounded-xl pl-4 border border-input transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 has-aria-invalid:border-destructive has-aria-invalid:ring-3 has-aria-invalid:ring-destructive/20 dark:bg-input/30 dark:has-aria-invalid:border-destructive/50 dark:has-aria-invalid:ring-destructive/40";
/** The bare input inside FIELD_FRAME, with no padding of its own: iOS draws the text selection up
 *  to the input's own edges (ignoring its padding), so a padded input spilled it onto the frame on
 *  the right and, with the text scrolled, on the left too (the user's screenshots). */
export const FIELD_INPUT =
  "h-full min-w-0 flex-1 rounded-none border-0 bg-transparent px-0 focus-visible:ring-0 aria-invalid:ring-0 dark:bg-transparent";

/**
 * "Paste" inside an empty field (the user: holding the field for the system Paste menu was too
 * fiddly in Telegram). Reads the clipboard (iOS confirms with its own bubble); nothing readable →
 * focuses the field for the system menu.
 */
export function PasteButton({
  onPaste,
  inputRef,
}: {
  onPaste: (text: string) => void;
  inputRef: RefObject<HTMLInputElement | null>;
}) {
  const [reading, setReading] = useState(false);
  const paste = async () => {
    if (reading) return;
    setReading(true);
    const { text } = await readText((t) => onPaste(t.trim()));
    setReading(false);
    if (text) return onPaste(text.trim());
    // nothing read: no message (the user didn't want one), just the field for the system menu
    inputRef.current?.focus();
  };
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="mr-1.5 shrink-0 text-muted-foreground"
      // don't take the focus from the field: the tap hid the keyboard and, with nothing to paste,
      // focusing the field brought it back, a visible lag (the user). iOS moves the focus on the
      // mousedown it fires after the touch. Not on pointerdown: preventing that also drops those
      // mouse events and may cost the tap its user activation (clipboard read; Paste broke).
      onMouseDown={(e) => e.preventDefault()}
      onClick={paste}
    >
      {/* reading: a spinner, so the tap visibly did something while iOS asks */}
      {reading ? <LoaderCircle className="animate-spin" /> : <ClipboardPaste />}
      Paste
    </Button>
  );
}
