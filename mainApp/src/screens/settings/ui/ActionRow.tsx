import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A full-width tappable row (＋ Find devices, Delete all data). Pure view. */
export function ActionRow({
  icon,
  destructive,
  onClick,
  children,
}: {
  icon?: ReactNode;
  destructive?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex h-14 w-full items-center gap-3 px-4 text-sm outline-none focus-visible:bg-muted",
        destructive ? "text-destructive" : "text-muted-foreground transition-colors hover:text-foreground active:bg-muted",
      )}
    >
      {icon}
      {children}
    </button>
  );
}
