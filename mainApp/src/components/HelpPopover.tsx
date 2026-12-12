import type { ReactNode } from "react";
import { CircleHelp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

/** (?) icon that opens a short explanation. Popover, not tooltip, so it works on touch.
 * `compact`: a note of a line or two, as wide as its text, no heading (`title` is only the label). */
export function HelpPopover({ title, compact, children }: { title: string; compact?: boolean; children: ReactNode }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button type="button" variant="ghost" size="icon-xs" className="text-muted-foreground" aria-label={title}>
          <CircleHelp />
        </Button>
      </PopoverTrigger>
      {compact ? (
        <PopoverContent align="start" collisionPadding={16} className="w-auto max-w-[min(20rem,calc(100vw-2rem))] px-3 py-2 text-xs text-muted-foreground">
          {children}
        </PopoverContent>
      ) : (
        <PopoverContent align="start" collisionPadding={16} className="w-[min(20rem,calc(100vw-2rem))] text-sm">
          <p className="font-medium">{title}</p>
          <div className="mt-1 text-muted-foreground">{children}</div>
        </PopoverContent>
      )}
    </Popover>
  );
}
