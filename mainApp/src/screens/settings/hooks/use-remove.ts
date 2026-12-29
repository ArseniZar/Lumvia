import { useState } from "react";
import { REMOVE_MS } from "../ui/layout";

/** Waits for the confirm dialog to fade out (160 ms) before the row starts folding up. */
const DIALOG_OUT_MS = 140;

/**
 * Remove with a confirm dialog, smoothly (the user: removal was abrupt): after Remove the dialog
 * fades out, the row folds up (`removing`), and only then `remove` runs, so the rows below slide
 * up. Reduced motion: removed at once.
 */
export function useRemove(remove: () => void) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [removing, setRemoving] = useState(false);
  const confirm = () => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return remove();
    setTimeout(() => setRemoving(true), DIALOG_OUT_MS);
    setTimeout(remove, DIALOG_OUT_MS + REMOVE_MS);
  };
  return { confirmOpen, setConfirmOpen, ask: () => setConfirmOpen(true), confirm, removing };
}
