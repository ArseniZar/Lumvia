import { useEffect, useState } from "react";
import { copyText } from "@/lib/clipboard";

const DONE_MS = 1500;

/** Copy `text`; `done` is true for a moment after it worked (the icon turns into a check). */
export function useCopy(text: string) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(false), DONE_MS);
    return () => clearTimeout(t);
  }, [done]);
  return { done, copy: async () => setDone(await copyText(text)) };
}
