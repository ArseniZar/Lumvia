import { useState } from "preact/hooks";
import { LoaderCircle, RefreshCw } from "lucide-preact";
import type { WifiNetwork } from "@/lib/api";
import { cn } from "@/lib/utils";
import { isSecured } from "@/lib/wifi";
import { useScan } from "@/hooks/useScan";
import { useConnect } from "@/hooks/useConnect";
import { useHistoryStep } from "@/hooks/useHistoryStep";
import { useSession } from "@/hooks/useSession";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { NetworkList } from "@/components/NetworkList";
import { NetworkForm } from "@/components/NetworkForm";
import { ConnectStatus } from "@/components/ConnectStatus";
import { SetupDone } from "@/components/SetupDone";

type Selected = { ssid?: string; secured: boolean };

export function App() {
  const { networks, error, scan } = useScan();
  const connection = useConnect();
  const [selected, setSelected] = useState<Selected | null>(null);
  const session = useSession();

  const step = useHistoryStep(() => {
    setSelected(null);
    connection.setState((c) => (c?.phase === "connecting" ? c : null));
  });

  function pick(n: WifiNetwork | null) {
    setSelected(n ? { ssid: n.ssid, secured: isSecured(n) } : { secured: true });
    step.push();
  }

  return (
    <main class="mx-auto flex max-w-md flex-col gap-6 pt-[max(2.5rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[max(2.5rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] max-[360px]:gap-4 max-[360px]:pt-6">
      <header class="space-y-1 px-1">
        <div class="flex items-start justify-between gap-3">
          <div class="space-y-1">
            <p class="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">
              Lumvia
            </p>
            <h1 class="text-2xl font-semibold tracking-tight">Wi-Fi setup</h1>
          </div>
          {session.phase !== "done" && (
            <Button variant="outline" class="h-9 shrink-0" disabled={session.phase === "finishing"} onClick={session.finish}>
              {session.phase === "finishing" && <LoaderCircle size={16} class="animate-spin" />}
              Finish
            </Button>
          )}
        </div>
        <p class="text-sm text-muted-foreground">Choose the network your Lumvia controller should join.</p>
        {session.error && <p class="text-sm text-destructive">{session.error}</p>}
      </header>

      <Card class="beam">
        {session.phase === "done" ? (
          <SetupDone />
        ) : connection.state ? (
          <ConnectStatus state={connection.state} onBack={() => connection.setState(null)} />
        ) : (
          <>
            {selected && <NetworkForm {...selected} onSubmit={connection.connect} onBack={step.back} />}
            <div hidden={!!selected}>
              <div class="flex items-center justify-between border-b border-border py-2 pr-2 pl-4">
                <span class="text-sm font-medium text-muted-foreground">Networks</span>
                <Button variant="ghost" size="icon" aria-label="Rescan" disabled={networks === null} onClick={scan}>
                  <RefreshCw size={16} class={cn(networks === null && "animate-spin")} />
                </Button>
              </div>
              {error && <p class="border-b border-border px-4 py-3 text-sm text-destructive">{error}</p>}
              <NetworkList networks={networks} onPick={pick} />
            </div>
          </>
        )}
      </Card>
    </main>
  );
}
