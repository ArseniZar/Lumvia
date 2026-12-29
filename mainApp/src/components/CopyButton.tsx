import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCopy } from "@/hooks/use-copy";

/** Icon button that copies `text`; the icon turns into a check for a moment (no toast needed). */
export function CopyButton({ text, label }: { text: string; label: string }) {
  const { done, copy } = useCopy(text);

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="shrink-0 text-muted-foreground"
      aria-label={done ? "Copied" : label}
      title={done ? "Copied" : label}
      onClick={copy}
    >
      {done ? <Check className="text-foreground animate-in zoom-in-50" /> : <Copy />}
    </Button>
  );
}
