import { Bot, Cpu, Lightbulb } from "lucide-preact";
import type { WifiStatus } from "@/hooks/useWifiStatus";
import { MenuItem } from "@/components/ui/menu-item";
import { WifiItem } from "@/components/WifiItem";

export function Menu({ wifi, onPick }: { wifi: WifiStatus | null; onPick: (section: "network" | "led" | "telegram" | "firmware") => void }) {
  return (
    <ul class="animate-in divide-y divide-border">
      <WifiItem title="Network" status={wifi} onClick={() => onPick("network")} />
      <MenuItem
        icon={<Lightbulb size={20} class="shrink-0" />}
        title="LED strip"
        text="Name and number of LEDs"
        onClick={() => onPick("led")}
      />
      <MenuItem
        icon={<Bot size={20} class="shrink-0" />}
        title="Telegram bot"
        text="Bot token"
        onClick={() => onPick("telegram")}
      />
      <MenuItem
        icon={<Cpu size={20} class="shrink-0" />}
        title="Firmware update"
        text="Upload a new version"
        onClick={() => onPick("firmware")}
      />
    </ul>
  );
}
