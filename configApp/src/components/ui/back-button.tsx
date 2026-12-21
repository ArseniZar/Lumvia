import { ArrowLeft } from "lucide-preact";
import { Button } from "@/components/ui/button";

export function BackButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button type="button" variant="ghost" class="-ml-4 self-start text-muted-foreground" onClick={onClick}>
      <ArrowLeft size={18} /> {label}
    </Button>
  );
}
