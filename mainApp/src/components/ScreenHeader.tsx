import type { ReactNode } from "react";
import { Spotlight } from "@/components/Spotlight";
import { cn } from "@/lib/utils";

/** Screen title in configApp's header style: "LUMVIA" wordmark, big title, optional muted subtitle. */
export function ScreenHeader({
  title,
  subtitle,
  wordmark = true,
  className,
  glow,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  wordmark?: boolean;
  className?: string;
  /** Tints the spotlight in this color (the light's color on Control). */
  glow?: string | null;
}) {
  return (
    <header className={cn("relative isolate space-y-1 text-center", className)}>
      <Spotlight color={glow} />
      {wordmark && <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">Lumvia</p>}
      <h1 className="text-2xl font-light tracking-wide">{title}</h1>
      {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
    </header>
  );
}
