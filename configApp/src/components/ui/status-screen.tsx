import type { ComponentChildren } from "preact";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const TONES = {
  neutral: "bg-muted",
  success: "bg-success/15 text-success",
  error: "bg-destructive/15 text-destructive",
};

interface Props {
  icon: ComponentChildren;
  tone?: keyof typeof TONES;
  title: string;
  children: ComponentChildren;
  action?: { label: string; onClick: () => void };
}

export function StatusScreen({ icon, tone = "neutral", title, children, action }: Props) {
  return (
    <div class="flex animate-in flex-col items-center gap-4 px-6 py-8 text-center">
      <div key={title} class={cn("flex size-14 animate-pop items-center justify-center rounded-full", TONES[tone])}>
        {icon}
      </div>
      <div class="space-y-1">
        <h2 class="text-lg font-semibold">{title}</h2>
        <p class="text-sm text-muted-foreground">{children}</p>
      </div>
      {action && (
        <Button variant="outline" class="w-full" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  );
}
