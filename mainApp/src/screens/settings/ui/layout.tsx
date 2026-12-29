import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// Pure building blocks of the Settings screens: grouped cards (containers, 2xl) of rows
// (elements). No state, no store: everything comes in through props.

export function Section({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <SectionLabel>{label}</SectionLabel>
      <Card>{children}</Card>
    </section>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <h2 className="px-1 text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">{children}</h2>;
}

export function Card({ children }: { children: ReactNode }) {
  return (
    <div className="divide-y divide-border overflow-hidden rounded-2xl bg-card ring-1 ring-border">{children}</div>
  );
}

/** How long a removed row takes to fold up (`useRemove` waits for it). */
export const REMOVE_MS = 240;

/** `removing`: the row fades and folds up (its height to 0) before it leaves the list, so the rows
 * under it slide up instead of jumping (the user: removal was abrupt). */
export function Row({ children, removing = false }: { children: ReactNode; removing?: boolean }) {
  return (
    <div
      style={{ transitionDuration: `${REMOVE_MS}ms` }}
      className={cn(
        "grid grid-rows-[1fr] transition-[grid-template-rows,opacity] ease-in-out motion-reduce:transition-none",
        removing && "pointer-events-none grid-rows-[0fr] opacity-0",
      )}
    >
      <div className="min-h-0 overflow-hidden">
        <div className="flex min-h-14 items-center gap-1 py-2 pr-2 pl-4">{children}</div>
      </div>
    </div>
  );
}

export function MenuItem({
  icon,
  destructive,
  onClick,
  children,
}: {
  icon: ReactNode;
  destructive?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex h-10 items-center gap-2.5 rounded-xl px-3 text-sm outline-none hover:bg-muted focus-visible:bg-muted [&_svg]:size-4",
        destructive ? "text-destructive" : "[&_svg]:text-muted-foreground",
      )}
    >
      {icon}
      {children}
    </button>
  );
}
