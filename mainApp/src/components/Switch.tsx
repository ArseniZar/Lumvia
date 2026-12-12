import { cn } from "@/lib/utils";

/** iOS-style on/off switch (role="switch"); the label is the caller's (aria-labelledby or a <label>). */
export function Switch({
  checked,
  onChange,
  className,
  ...aria
}: {
  checked: boolean;
  onChange: (on: boolean) => void;
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-6 w-10 shrink-0 rounded-full ring-1 ring-border transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        checked ? "bg-foreground" : "bg-muted",
        className,
      )}
      {...aria}
    >
      <span
        className={cn(
          "absolute top-0.5 left-0.5 size-5 rounded-full shadow-sm transition-[translate,background-color] duration-200",
          checked ? "translate-x-4 bg-background" : "bg-muted-foreground",
        )}
      />
    </button>
  );
}
