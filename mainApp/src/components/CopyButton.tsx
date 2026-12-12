import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { copyText } from "@/lib/clipboard";

const DONE_MS = 1500;

/** Icon button that copies `text`; the icon turns into a check for a moment (no toast needed). */
export function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(false), DONE_MS);
    return () => clearTimeout(t);
  }, [done]);

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="shrink-0 text-muted-foreground"
      aria-label={done ? "Copied" : label}
      title={done ? "Copied" : label}
      onClick={async () => setDone(await copyText(text))}
    >
      {done ? <Check className="text-foreground animate-in zoom-in-50" /> : <Copy />}
    </Button>
  );
}
