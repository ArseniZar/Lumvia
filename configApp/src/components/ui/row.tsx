import type { ComponentChildren } from "preact";

export function Row({ onClick, children }: { onClick: () => void; children: ComponentChildren }) {
  return (
    <button
      type="button"
      class="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/60 active:bg-accent"
      onClick={onClick}
    >
      {children}
    </button>
  );
}
