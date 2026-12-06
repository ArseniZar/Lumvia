import { useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import { ChevronDown, ChevronRight, Lock, Plus, Wifi, WifiHigh, WifiLow, WifiZero } from "lucide-preact";
import type { WifiNetwork } from "@/lib/api";
import { cn } from "@/lib/utils";
import { isSecured, signalBars } from "@/lib/wifi";

const SIGNAL_ICONS = [WifiZero, WifiLow, WifiHigh, Wifi];
const COLLAPSED_COUNT = 8;

interface Props {
  networks: WifiNetwork[] | null;
  /** `null` = "Other network…" */
  onPick: (network: WifiNetwork | null) => void;
}

export function NetworkList({ networks, onPick }: Props) {
  const [showAll, setShowAll] = useState(false);

  if (networks === null) {
    return (
      <ul class="divide-y divide-border" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <li key={i} class="flex h-14 items-center gap-3 px-4">
            <div class="size-5 animate-pulse rounded-full bg-muted" />
            <div class="h-4 w-32 animate-pulse rounded bg-muted" />
          </li>
        ))}
      </ul>
    );
  }

  const collapsible = networks.length > COLLAPSED_COUNT;
  const visible = collapsible && !showAll ? networks.slice(0, COLLAPSED_COUNT) : networks;

  return (
    <ul class="divide-y divide-border">
      {visible.map((n, i) => (
        <li key={n.ssid} class="animate-in" style={{ animationDelay: `${Math.min(i, 10) * 25}ms` }}>
          <Row onClick={() => onPick(n)}>
            <Signal rssi={n.rssi} />
            <span class="min-w-0 flex-1 truncate">{n.ssid}</span>
            {isSecured(n) && <Lock size={14} class="shrink-0 text-muted-foreground" aria-label="Secured" />}
            <ChevronRight size={16} class="-mr-1 shrink-0 text-muted-foreground" />
          </Row>
        </li>
      ))}

      {networks.length === 0 && <li class="px-4 py-6 text-center text-sm text-muted-foreground">No networks found</li>}

      {collapsible && (
        <li>
          <Row onClick={() => setShowAll(!showAll)}>
            <ChevronDown size={20} class={cn("shrink-0 text-muted-foreground transition-transform", showAll && "rotate-180")} />
            <span class="flex-1 text-muted-foreground">
              {showAll ? "Show less" : `Show ${networks.length - COLLAPSED_COUNT} more`}
            </span>
          </Row>
        </li>
      )}

      <li>
        <Row onClick={() => onPick(null)}>
          <Plus size={20} class="shrink-0 text-muted-foreground" />
          <span class="flex-1">Other network…</span>
          <ChevronRight size={16} class="-mr-1 shrink-0 text-muted-foreground" />
        </Row>
      </li>
    </ul>
  );
}

/** Dimmed full icon underneath, so a weak signal isn't just a dot. */
function Signal({ rssi }: { rssi: number }) {
  const Icon = SIGNAL_ICONS[signalBars(rssi)];
  return (
    <span class="relative size-5 shrink-0">
      <Wifi size={20} class="absolute inset-0 opacity-25" />
      <Icon size={20} class="absolute inset-0" />
    </span>
  );
}

function Row({ onClick, children }: { onClick: () => void; children: ComponentChildren }) {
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
