import { useEffect } from "preact/hooks";
import { Check, X } from "lucide-preact";
import { Spinner } from "@/components/ui/spinner";
import { StatusScreen } from "@/components/ui/status-screen";
import { flashBeam } from "@/lib/utils";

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
  const name = <b class="break-all text-foreground">{ssid}</b>;

  useEffect(() => {
    if (phase !== "connecting") flashBeam(phase === "connected");
  }, [phase]);

  if (phase === "connecting") {
    return (
      <StatusScreen icon={<Spinner size={28} />} title="Connecting…">
        Connecting to {name}. This may take up to 30 seconds.
      </StatusScreen>
    );
  }
  if (phase === "connected") {
    return (
      <StatusScreen icon={<Check size={28} />} tone="success" title="Connected" action={{ label: "Back to menu", onClick: onMenu }}>
        The controller is now on {name}. Press Close when you are done.
      </StatusScreen>
    );
  }
  return (
    <StatusScreen icon={<X size={28} />} tone="error" title="Couldn't connect" action={{ label: "Try again", onClick: onBack }}>
      {state.reason}
    </StatusScreen>
  );
}
