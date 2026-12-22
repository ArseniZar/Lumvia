import { LoaderCircle } from "lucide-preact";
import { cn } from "@/lib/utils";

export function Spinner({ size = 16, class: className }: { size?: number; class?: string }) {
  return <LoaderCircle size={size} class={cn("shrink-0 animate-spin", className)} />;
}
