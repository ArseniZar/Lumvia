import { useState } from "preact/hooks";
import { Globe, Router } from "lucide-preact";
import { api, UnreachableError } from "@/lib/api";
import { sleep } from "@/lib/utils";
import type { WifiStatus } from "@/hooks/useWifiStatus";
import { BackButton } from "@/components/ui/back-button";
import { MenuItem } from "@/components/ui/menu-item";
import { Reconnect } from "@/components/Reconnect";
import { ResetSection } from "@/components/ResetSection";
import { WifiItem } from "@/components/WifiItem";

const RESTART_MS = 1000;

interface Props {
  wifi: WifiStatus | null;
  onPick: (section: "wifi" | "ap" | "mdns") => void;
  onBack: () => void;
}

export function NetworkMenu({ wifi, onPick, onBack }: Props) {
  const [reconnect, setReconnect] = useState<{ ssid: string | null } | null>(null);

  async function reset() {
    const before = await api.getNetworkConfig();
    try {
      await api.resetNetworkConfig();
      await sleep(RESTART_MS);
      const after = await api.getNetworkConfig();
      if (after.apSsid !== before.apSsid) setReconnect({ ssid: after.apSsid });
    } catch (e) {
      if (!(e instanceof UnreachableError)) throw e;
      setReconnect({ ssid: null });
    }
  }

  if (reconnect) return <Reconnect ssid={reconnect.ssid} onMenu={onBack} />;

  return (
    <div class="animate-in">
      <div class="border-b border-border px-4 py-1">
        <BackButton label="Menu" onClick={onBack} />
      </div>
      <ul class="divide-y divide-border border-b border-border">
        <WifiItem title="Wi-Fi" status={wifi} onClick={() => onPick("wifi")} />
        <MenuItem
          icon={<Router size={20} class="shrink-0" />}
          title="Access point"
          text="Hotspot name and password"
          onClick={() => onPick("ap")}
        />
        <MenuItem
          icon={<Globe size={20} class="shrink-0" />}
          title="mDNS"
          text="Address in your home network"
          onClick={() => onPick("mdns")}
        />
      </ul>
      <div class="p-4 py-3">
        <ResetSection
          question="Reset the access point and mDNS to defaults? The Wi-Fi connection is kept, but your phone may disconnect from the access point."
          onReset={reset}
        />
      </div>
    </div>
  );
}
