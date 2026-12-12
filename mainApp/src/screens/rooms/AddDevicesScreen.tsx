import { useEffect, useRef, useState } from "react";
import { CheckCheck, LoaderCircle, RotateCw } from "lucide-react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { BackButton, isFromSettings } from "@/components/BackButton";
import { HelpPopover } from "@/components/HelpPopover";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Button } from "@/components/ui/button";
import { DeviceIcon } from "@/components/DeviceIcon";
import { cn } from "@/lib/utils";
import { roomName, useAppStore } from "@/store/app-store";
import { usePanelStore } from "@/store/panel-store";
import { useDeviceScan, type FoundDevice } from "./useDeviceScan";
import { VT } from "@/lib/nav-transition";

export function AddDevicesScreen() {
  const bot = useAppStore((s) => s.bot)!;
  const room = useAppStore((s) => s.rooms.find((r) => r.id === s.currentRoomId));
  if (!room) return <Navigate to="/setup/room" replace />;
  return <Scan token={bot.token} roomId={room.id} roomTitle={roomName(room)} />;
}

function Scan({ token, roomId, roomTitle }: { token: string; roomId: number; roomTitle: string }) {
  const navigate = useNavigate();
  // From Settings (Add room → here): Back, and Add returns to Settings.
  const fromSettings = isFromSettings(useLocation().state);
  const addDevices = useAppStore((s) => s.addDevices);
  const known = useAppStore((s) => s.devices.filter((d) => d.roomId === roomId).map((d) => d.id).join());
  const { found, power, status, error, secondsLeft, rescan } = useDeviceScan(token, roomId);
  const setDevicesOn = usePanelStore((s) => s.setDevicesOn);
  // Nothing is picked by default: the user picks devices (or Select all) before Add.
  const [picked, setPicked] = useState<Set<string>>(new Set());

  const isKnown = (d: FoundDevice) => known.split(",").includes(d.id);
  const selectable = found.filter((d) => !isKnown(d));
  // Already added ones stay out of the list while scanning and are appended at the end once it's
  // over, so rows never move under the user's finger.
  const ordered = status === "scanning" ? selectable : [...selectable, ...found.filter(isKnown)];
  const selected = selectable.filter((d) => picked.has(d.id));
  const allPicked = selectable.length > 0 && selected.length === selectable.length;
  const scanning = status === "scanning";

  const [expanded, setExpanded] = useState(false);
  // Phone list height, animated between COLLAPSED and the content's height, then "auto" so devices
  // found while open still fit. Hidden rows come back before opening and go away after closing.
  const listRef = useRef<HTMLDivElement>(null);
  const [listHeight, setListHeight] = useState(COLLAPSED);
  const [showAll, setShowAll] = useState(false);
  const noMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  const open = () => {
    setExpanded(true);
    setShowAll(true);
    if (noMotion()) return setListHeight("auto");
    // after React has rendered the hidden rows: grow to their full height
    requestAnimationFrame(() => listRef.current && setListHeight(`${listRef.current.scrollHeight}px`));
  };
  const close = () => {
    setExpanded(false);
    if (noMotion()) {
      setShowAll(false);
      return setListHeight(COLLAPSED);
    }
    // from "auto" a transition can't start: pin the current height first, shrink on the next frame
    if (listRef.current) setListHeight(`${listRef.current.offsetHeight}px`);
    requestAnimationFrame(() => requestAnimationFrame(() => setListHeight(COLLAPSED)));
  };
  const settled = () => {
    if (expanded) setListHeight("auto");
    else setShowAll(false);
  };

  const toggle = (id: string) =>
    setPicked((set) => {
      const next = new Set(set);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const toggleAll = () => setPicked(allPicked ? new Set() : new Set(selectable.map((d) => d.id)));

  const add = () => {
    addDevices(selected.map((d) => ({ ...d, roomId })));
    // their real power from the `state` replies; a device that hasn't answered yet counts as on
    setDevicesOn(selected.filter((d) => power[d.id] === false).map((d) => d.id), false);
    setDevicesOn(selected.filter((d) => power[d.id] !== false).map((d) => d.id), true);
    if (fromSettings) navigate(-1);
    else navigate("/", { ...VT, replace: true });
  };

  // From sm the list scrolls inside: while more rows are below, its bottom edge fades out (a hint
  // that it scrolls; the user wanted to try it)
  const [moreBelow, setMoreBelow] = useState(false);
  const checkMore = () => {
    const el = listRef.current;
    if (el) setMoreBelow(el.scrollTop + el.clientHeight < el.scrollHeight - 1);
  };
  useEffect(checkMore, [ordered.length]);

  // phones: once PHONE_ROWS devices answered, the last reserved row becomes "Show more"
  const long = ordered.length >= PHONE_ROWS;
  const collapsed = long && !showAll;

  return (
    <div className="flex flex-1 flex-col justify-center gap-6">
      {fromSettings && <BackButton />}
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

/** Collapsed phone list: 2 rows (h-16) + the bar (h-10). */
const COLLAPSED = "10.5rem";

/** On a phone, once this many answer, the last one gives way to a "Show more" bar (h-10, like the
 *  panel's top bar). So a collapsed list never shows more than 2 rows (h-16) + that bar: h-[10.5rem].
 *  From sm the list reserves 4 rows (sm:h-64) and scrolls. */
const PHONE_ROWS = 3;

/** Tap the row to pick the device: a picked one has its bulb lit, the others are off (dark tile). */
function DeviceRow(props: {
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
function WideChevron({ className }: { className?: string }) {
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

function EmptyState({ scanning, error }: { scanning: boolean; error: string | null }) {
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
