import type { HTMLAttributes } from "preact";
import { cn } from "@/lib/utils";

export function Card({ class: className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div class={cn("rounded-xl border border-border bg-card text-card-foreground", className as string)} {...props} />;
}
