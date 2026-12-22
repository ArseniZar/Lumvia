import { ArrowLeft } from "lucide-preact";

export function BackButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      class="-ml-2 inline-flex h-9 items-center gap-2 self-start rounded-lg px-2 text-sm font-medium text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      onClick={onClick}
    >
      <ArrowLeft size={18} /> {label}
    </button>
  );
}
