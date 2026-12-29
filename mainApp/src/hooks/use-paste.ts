import { useState, type RefObject } from "react";
import { readText } from "@/lib/clipboard";

/**
 * Paste into a field: reads the clipboard (iOS confirms with its own bubble); nothing readable →
 * focuses the field for the system menu (no message: the user didn't want one). `reading` while
 * waiting, so the button can show a spinner.
 */
export function usePaste(onPaste: (text: string) => void, inputRef: RefObject<HTMLInputElement | null>) {
  const [reading, setReading] = useState(false);
  const paste = async () => {
    if (reading) return;
    setReading(true);
    const { text } = await readText((t) => onPaste(t.trim()));
    setReading(false);
    if (text) return onPaste(text.trim());
    inputRef.current?.focus();
  };
  return { reading, paste };
}
