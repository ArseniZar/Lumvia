import { Wifi } from "lucide-preact";
import { Button } from "@/components/ui/button";

export function Reconnect({ ssid, onMenu }: { ssid: string | null; onMenu: () => void }) {
  return (
    <div class="flex animate-in flex-col items-center gap-4 px-6 py-10 text-center">
      <div class="flex size-14 animate-pop items-center justify-center rounded-full bg-muted">
        <Wifi size={28} />
      </div>
      <div class="space-y-1">
        <h2 class="text-lg font-semibold">Reconnect your phone</h2>
        <p class="text-sm text-muted-foreground">
          The access point is restarting. In your phone's Wi-Fi settings, connect to{" "}
          {ssid ? <b class="break-all text-foreground">{ssid}</b> : "the controller's default network"}. If it isn't
          there, the change wasn't saved: use the previous name and password.
        </p>
      </div>
      <Button variant="outline" class="w-full" onClick={onMenu}>
        Back to menu
      </Button>
    </div>
  );
}
