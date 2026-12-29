import { HelpPopover } from "@/components/HelpPopover";
import { DeviceIcon } from "@/components/DeviceIcon";
import { cn } from "@/lib/utils";
import type { FoundDevice } from "../hooks/use-device-scan";

// Pure pieces of the Find devices list.

/** Tap the row to pick the device: a picked one has its bulb lit, the others are off (dark tile). */
export function DeviceRow(props: {
  device: FoundDevice;
  added: boolean;
  checked: boolean;
  onToggle: () => void;
  className?: string;
}) {
  const { device, added, checked, onToggle, className } = props;
  const lit = checked && !added;
  return (
    <li className={cn("animate-in border-t border-border first:border-t-0", className)}>
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        disabled={added}
        onClick={onToggle}
        className={cn(
          "flex h-16 w-full items-center gap-3 px-4 text-left transition-opacity outline-none focus-visible:bg-muted/50",
          added && "opacity-60",
        )}
      >
        <DeviceIcon lit={lit} />
        {/* MAC stays out of the way: small and dim, full value on hover */}
        <span className="min-w-0 flex-1" title={device.id}>
          <span className="block truncate font-medium">{device.name}</span>
          <span className="block truncate font-mono text-xs text-muted-foreground/70">{device.id}</span>
        </span>
        {added && <span className="text-xs text-muted-foreground">Added</span>}
      </button>
    </li>
  );
}

/** A chevron as tall as lucide's but twice as wide: reads as "the list goes on" under a full-width row. */
export function WideChevron({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 16"
      aria-hidden
      className={cn("h-4 w-8", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 6l11 5 11-5" />
    </svg>
  );
}

export function EmptyState({ scanning, error }: { scanning: boolean; error: string | null }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center text-sm text-muted-foreground">
      {error ? (
        <p className="text-destructive">{error}</p>
      ) : scanning ? (
        <p>Looking for devices in this room…</p>
      ) : (
        <div className="flex items-center gap-1.5">
          <p>No devices answered</p>
          <HelpPopover title="Device not found?">
            <ul className="flex list-disc flex-col gap-1 pl-4">
              <li>Check that the device is powered and online.</li>
              <li>Its own bot must be an admin of this channel.</li>
            </ul>
          </HelpPopover>
        </div>
      )}
    </div>
  );
}
