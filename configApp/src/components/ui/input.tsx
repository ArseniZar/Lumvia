import type { InputHTMLAttributes } from "preact";
import { cn } from "@/lib/utils";

export function Input({ class: className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      class={cn(
        // text-base (16px): smaller makes iOS zoom in on focus
        "h-11 w-full rounded-lg border border-input bg-transparent px-3 text-base outline-none",
        "placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring",
        className as string,
      )}
      {...props}
    />
  );
}
