import { Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The device mark everywhere a device is listed (scan list, picker, Settings): a bulb in a small
 * tile = an LED controller. Lit (light tile, soft glow) = picked; otherwise dark. Another kind of
 * device would get its own icon in the same tile.
 */
export function DeviceIcon({ lit = false, className }: { lit?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-lg transition-[background-color,color,box-shadow] sm:size-9",
        lit ? "bg-foreground text-background dark:shadow-[0_0_1rem_oklch(1_0_0/0.25)]" : "bg-muted text-muted-foreground",
        className,
      )}
    >
      <Lightbulb className="size-4" />
    </span>
  );
}
