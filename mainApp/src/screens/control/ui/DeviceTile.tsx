import { Power } from "lucide-react";
import { DeviceIcon } from "@/components/DeviceIcon";
import { cn } from "@/lib/utils";
import { deviceName, type Device } from "@/store/app-store";

/**
 * Same look as the scan list: a picked device has its bulb lit. The power button on the right
 * turns that device on/off without picking it (the user: no need to switch to each one).
 */
export function DeviceTile(props: { device: Device; picked: boolean; on: boolean; onClick: () => void; onTogglePower: () => void }) {
  const { device, picked, on, onClick, onTogglePower } = props;
  return (
    <div
      className={cn(
        "pointer-events-auto flex h-16 min-w-0 items-center rounded-xl bg-card ring-1 ring-border transition-colors animate-pop has-[button:focus-visible]:ring-ring hover:has-[[role=checkbox]:hover]:bg-muted",
        picked && "ring-foreground/40",
      )}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={picked}
        onClick={onClick}
        title={device.id}
        className="flex h-full min-w-0 flex-1 items-center gap-2.5 rounded-l-xl pl-2.5 text-left outline-none sm:gap-3 sm:pl-3"
      >
        <DeviceIcon lit={picked} className="shrink-0" />
        <span className="min-w-0 truncate font-medium">{deviceName(device)}</span>
      </button>
      <button
        type="button"
        aria-pressed={on}
        aria-label={`${deviceName(device)}: ${on ? "turn off" : "turn on"}`}
        title={on ? "Turn off" : "Turn on"}
        onClick={onTogglePower}
        className={cn(
          "mx-1 flex size-9 shrink-0 items-center justify-center rounded-full sm:mx-2 sm:size-10 transition-colors outline-none touch-manipulation active:scale-95",
          on ? "text-foreground hover:bg-foreground/10" : "text-muted-foreground/40 hover:bg-foreground/10 hover:text-muted-foreground",
        )}
      >
        <Power className="size-5" strokeWidth={2} />
      </button>
    </div>
  );
}
