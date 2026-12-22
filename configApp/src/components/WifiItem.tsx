import { Wifi, WifiOff } from "lucide-preact";
import type { WifiStatus } from "@/hooks/useWifiStatus";
import { cn } from "@/lib/utils";
import { MenuItem } from "@/components/ui/menu-item";

const TEXT = { connecting: "Connecting…", disconnected: "Not connected", unreachable: "Can't reach the device" };

export function WifiItem({ title, status, onClick }: { title: string; status: WifiStatus | null; onClick: () => void }) {
  const state = status?.state;
  const Icon = state === "disconnected" || state === "unreachable" ? WifiOff : Wifi;

  return (
    <MenuItem
      icon={
        <Icon size={20} class={cn("shrink-0", state === "connected" && "text-success", state === "connecting" && "animate-pulse")} />
      }
      title={title}
      text={!status ? "Checking…" : status.state === "connected" ? `Connected to ${status.ssid}` : TEXT[status.state]}
      onClick={onClick}
    />
  );
}
