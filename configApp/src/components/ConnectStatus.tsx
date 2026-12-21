import { Check, LoaderCircle, X } from "lucide-preact";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ConnectState = { ssid: string } & (
  | { phase: "connecting" }
  | { phase: "connected" }
  | { phase: "failed"; reason: string }
);

interface Props {
  state: ConnectState;
  onBack: () => void;
  onMenu: () => void;
}

export function ConnectStatus({ state, onBack, onMenu }: Props) {
  const { phase, ssid } = state;
  const Icon = phase === "connecting" ? LoaderCircle : phase === "connected" ? Check : X;

  return (
    <div class="flex animate-in flex-col items-center gap-4 px-6 py-10 text-center">
      <div
        key={phase}
        class={cn(
          "flex size-14 animate-pop items-center justify-center rounded-full",
          phase === "connected" ? "bg-success/15 text-success" : phase === "failed" ? "bg-destructive/15 text-destructive" : "bg-muted",
        )}
      >
        <Icon size={28} class={cn(phase === "connecting" && "animate-spin")} />
      </div>

      <div class="space-y-1">
        <h2 class="text-lg font-semibold">
          {phase === "connecting" ? "Connecting…" : phase === "connected" ? "Connected" : "Couldn't connect"}
        </h2>
        <p class="text-sm text-muted-foreground">
          {phase === "connecting" && <>Connecting to <b class="break-all text-foreground">{ssid}</b>. This may take up to 30 seconds.</>}
          {phase === "connected" && <>The controller is now on <b class="break-all text-foreground">{ssid}</b>. Press Close when you are done.</>}
          {phase === "failed" && state.reason}
        </p>
      </div>

      {phase === "connected" && (
        <Button variant="outline" class="w-full" onClick={onMenu}>
          Back to menu
        </Button>
      )}
      {phase === "failed" && (
        <Button variant="outline" class="w-full" onClick={onBack}>
          Try again
        </Button>
      )}
    </div>
  );
}
