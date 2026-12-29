import { CheckCheck, LoaderCircle, RotateCw } from "lucide-react";
import { Navigate } from "react-router";
import { BackButton } from "@/components/BackButton";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PHONE_ROWS, useAddDevices, useExpandableList, useScanRoom } from "./hooks/use-add-devices";
import { DeviceRow, EmptyState, WideChevron } from "./ui/ScanList";

export function AddDevicesScreen() {
  const target = useScanRoom();
  if (!target) return <Navigate to="/setup/room" replace />;
  return <Scan {...target} />;
}

/** Find devices in one room: the scan (useAddDevices) and the list's open/close (useExpandableList). */
function Scan({ token, roomId, roomTitle }: { token: string; roomId: number; roomTitle: string }) {
  const scan = useAddDevices(token, roomId);
  const list = useExpandableList(scan.ordered.length);
  const { found, error, secondsLeft, rescan, ordered, selectable, selected, allPicked, scanning, isKnown, picked, toggle, toggleAll, add } = scan;
  const { listRef, listHeight, expanded, open, close, settled, checkMore, moreBelow, long, collapsed } = list;
  return (
    <div className="flex flex-1 flex-col justify-center gap-6">
      <BackButton />
      <ScreenHeader title="Find devices" subtitle={roomTitle} />

      {/* Fixed height (rows reserved up front), so the page doesn't jump while devices answer. */}
      <div
        className={cn(
          "content-column relative rounded-2xl bg-card ring-1 ring-border [--beam-length:8%] [--beam-width:1px] sm:[--beam-length:20%] sm:[--beam-width:2px]",
          scanning && "beam",
        )}
      >
        {/* status bar of the panel: scan progress or result, select all, rescan */}
        <div className="flex h-10 items-center justify-between gap-3 border-b border-border pr-1.5 pl-4 text-sm text-muted-foreground select-none">
          {scanning ? (
            <span className="flex items-center gap-2 tabular-nums">
              <LoaderCircle className="size-3.5 animate-spin" />
              Searching… {secondsLeft} s
            </span>
          ) : (
            <span className={cn("truncate", error && "text-destructive")} title={error ?? undefined}>
              {error ? "Scan failed" : `Found ${found.length}`}
            </span>
          )}
          <div className="flex shrink-0 items-center gap-1">
            {selectable.length > 0 && (
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={toggleAll}
                aria-pressed={allPicked}
                aria-label={allPicked ? "Clear selection" : "Select all"}
                title={allPicked ? "Clear selection" : "Select all"}
                className={cn(allPicked && "text-foreground")}
              >
                <CheckCheck />
              </Button>
            )}
            {!scanning && (
              <Button variant="ghost" size="icon-sm" onClick={rescan} aria-label="Scan again" title="Scan again">
                <RotateCw />
              </Button>
            )}
          </div>
        </div>
        <div
          ref={listRef}
          // phones: open shows the whole list and the page grows (the user asked for it), no inner scroll
          style={{ "--list-h": listHeight } as React.CSSProperties}
          onTransitionEnd={(e) => e.target === e.currentTarget && settled()}
          onScroll={checkMore}
          className={cn(
            moreBelow && "sm:[mask-image:linear-gradient(to_bottom,black_calc(100%-3rem),transparent)]",
            "h-(--list-h) overflow-hidden overscroll-contain rounded-2xl transition-[height] duration-300 ease-out [scrollbar-color:var(--border)_transparent] [scrollbar-width:thin] sm:h-64 sm:overflow-y-auto sm:transition-none",
          )}
        >
          {ordered.length > 0 ? (
            <ul>
              {ordered.map((d, i) => (
                <DeviceRow
                  key={d.id}
                  className={cn(collapsed && i >= PHONE_ROWS - 1 && "max-sm:hidden")}
                  device={d}
                  added={isKnown(d)}
                  checked={isKnown(d) || picked.has(d.id)}
                  onToggle={() => toggle(d.id)}
                />
              ))}
              {long && (
                <li className="border-t border-border sm:hidden">
                  <button
                    type="button"
                    onClick={expanded ? close : open}
                    aria-expanded={expanded}
                    aria-label={expanded ? "Show less" : `Show ${ordered.length - (PHONE_ROWS - 1)} more`}
                    className="group flex h-10 w-full items-center justify-center text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:bg-muted/50"
                  >
                    <WideChevron className={cn("transition-transform duration-300", expanded && "rotate-180")} />
                  </button>
                </li>
              )}
            </ul>
          ) : (
            <EmptyState scanning={scanning} error={error} />
          )}
        </div>
      </div>

      <Button size="cta" disabled={selected.length === 0} onClick={add}>
        {selected.length > 1 ? `Add ${selected.length} devices` : "Add device"}
      </Button>
    </div>
  );
}
