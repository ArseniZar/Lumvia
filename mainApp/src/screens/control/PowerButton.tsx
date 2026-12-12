import { Power } from "lucide-react";
import { vibrate } from "@/lib/haptics";
import { cn } from "@/lib/utils";

/**
 * Big round on/off button. On: filled with the current color and glowing in it, so it shows what
 * the light looks like. Off: dark, grey icon, no glow.
 */
export function PowerButton({
  on,
  hex,
  iconColor,
  onToggle,
  small,
  className,
}: {
  /** The phone header version. */
  small?: boolean;
  on: boolean;
  hex: string;
  /** Icon color on the filled (on) button: the same contrast color as the hex text. */
  iconColor: string;
  onToggle: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? "Turn off" : "Turn on"}
      title={on ? "Turn off" : "Turn on"}
      onClick={() => {
        vibrate(10);
        onToggle();
      }}
      className={cn(
        small ? "size-10" : "size-14",
        "flex shrink-0 items-center justify-center rounded-full transition-[background-color,color,box-shadow] duration-200 ease-out outline-none select-none touch-manipulation focus-visible:ring-3 focus-visible:ring-ring active:scale-95",
        !on && "bg-card text-muted-foreground ring-1 ring-border",
        className,
      )}
      style={
        on
          ? { background: hex, color: iconColor, boxShadow: `0 0 ${small ? "1rem 0.125rem" : "1.5rem 0.25rem"} ${hex}80` }
          : undefined
      }
    >
      <Power className={small ? "size-5" : "size-6"} strokeWidth={2.25} />
    </button>
  );
}
