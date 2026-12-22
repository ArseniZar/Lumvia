import { Wifi } from "lucide-preact";
import { StatusScreen } from "@/components/ui/status-screen";

export function Reconnect({ ssid, onMenu }: { ssid: string | null; onMenu: () => void }) {
  return (
    <StatusScreen icon={<Wifi size={28} />} title="Reconnect your phone" action={{ label: "Back to menu", onClick: onMenu }}>
      The access point is restarting. In your phone's Wi-Fi settings, connect to{" "}
      {ssid ? <b class="break-all text-foreground">{ssid}</b> : "the controller's default network"}. If it isn't there,
      the change wasn't saved: use the previous name and password.
    </StatusScreen>
  );
}
