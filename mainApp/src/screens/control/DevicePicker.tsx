import { useEffect, useRef, useState } from "react";
import { CheckCheck, Power, TriangleAlert, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { vibrate } from "@/lib/haptics";
import { DeviceIcon } from "@/components/DeviceIcon";
import { cn } from "@/lib/utils";
import { isTelegram } from "@/lib/telegram/mini-app";
import { usePanelStore } from "@/store/panel-store";
import { deviceName, roomName, type Device, type Room } from "@/store/app-store";

/**
 * Full-screen device chooser over the control panel, grouped by room. Two modes (a switch at the
 * top, remembered): Single, where a tap on a tile applies it and closes, and Multiple, where taps
 * pick or unpick and apply at once (no Done button: closing keeps what is picked, and unpicking
 * everything keeps the last device). The page behind is blurred and can't be touched: a tap on
 * the blur, Escape or back closes it.
 */
/** How long the chooser takes to fade in and out; the parent keeps it mounted that long after closing. */
export const PICKER_FADE_MS = 200;

const SCROLL_FADE =
  "linear-gradient(to bottom, transparent, black var(--fade), black calc(100% - var(--fade)), transparent)";

export function DevicePicker(props: {
  closing: boolean;
  rooms: Room[];
  devices: Device[];
  selectedIds: string[];
  multiple: boolean;
  onMultipleChange: (on: boolean) => void;
  /** Single: the tapped device; the parent applies it and closes. */
  onDone: (ids: string[]) => void;
  /** Multiple: the picked devices (never empty), on every change. */
  onPick: (ids: string[]) => void;
  onClose: () => void;
}) {
  const { closing, rooms, devices, selectedIds, multiple, onMultipleChange, onDone, onPick, onClose } = props;
  // in the order they were picked: leaving Multiple keeps the last one
  const [picked, setPicked] = useState<string[]>(selectedIds);
  // starts hidden, shown a frame after mount so the fade-in transition runs
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    let id = requestAnimationFrame(() => (id = requestAnimationFrame(() => setEntered(true))));
    return () => cancelAnimationFrame(id);
  }, []);
  const visible = entered && !closing;

  // keep the page behind still while the chooser is open; Escape closes it
  useEffect(() => {
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !closing && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = before;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, closing]);

  const groups = rooms
    .map((room) => ({ room, devices: devices.filter((d) => d.roomId === room.id) }))
    .filter((g) => g.devices.length > 0);
  // in room order, so the first picked device (whose state the panel shows) is predictable
  const ordered = groups.flatMap((g) => g.devices).filter((d) => picked.includes(d.id));
  const allPicked = ordered.length === devices.length;

  // Multiple applies live, so every way of closing (X, blur, Escape, back) keeps the choice
  const pickedKey = ordered.map((d) => d.id).join(",");
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;
  useEffect(() => {
    if (multiple && !closing && pickedKey) onPickRef.current(pickedKey.split(","));
  }, [multiple, closing, pickedKey]);

  const tap = (id: string) => {
    if (closing) return;
    if (!multiple) {
      setPicked([id]); // lit while the chooser fades out
      return onDone([id]);
    }
    setPicked((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  };
  const toggleAll = () => setPicked(allPicked ? [] : devices.map((d) => d.id));
  const switchMode = (on: boolean) => {
    if (!on && picked.length > 1) {
      const last = picked.slice(-1);
      setPicked(last);
      onPick(last); // the effect only applies in Multiple
    }
    onMultipleChange(on);
  };

  return (
    <div
      role="dialog"
      aria-modal
      aria-label="Choose devices"
      style={{ transitionDuration: `${PICKER_FADE_MS}ms` }}
      className={cn(
        "fixed inset-0 z-50 flex items-center justify-center transition-opacity ease-out motion-reduce:transition-none",
        visible ? "opacity-100" : "opacity-0",
        closing && "pointer-events-none",
      )}
    >
      {/* the blur: covers the page, catches every tap */}
      <button
        type="button"
        aria-label="Close"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 bg-background/90 backdrop-blur-xl lg:bg-background/97"
      />
      {/* Phones: full screen, taps between the tiles fall through to the blur.
          From sm: a centered window sized to its content, the blur around it closes. */}
      <div
        style={{ transitionDuration: `${PICKER_FADE_MS}ms` }}
        className={cn(
          "pointer-events-none relative flex h-full w-full max-w-md flex-col gap-4 px-4 pt-[max(1.5rem,var(--safe-top))] max-sm:[html.tg_&]:pt-[calc(var(--safe-top)+1rem)] pb-[max(1.5rem,env(safe-area-inset-bottom))] transition-[translate,scale]",
          "sm:pointer-events-auto sm:h-auto sm:max-h-[min(40rem,85dvh)] sm:max-w-xl sm:gap-6 sm:rounded-2xl sm:p-12 sm:ring-1 sm:ring-border ease-out motion-reduce:transition-none",
          !visible && "translate-y-3 scale-[0.98]",
        )}
      >
        <div className="pointer-events-auto flex h-9 shrink-0 items-center gap-1 animate-in">
          {/* select-all sits on the left, so the switch and the close button never move */}
          <div className="flex flex-1 items-center gap-1">
            <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">Devices</p>
            {multiple && (
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={toggleAll}
                aria-pressed={allPicked}
                aria-label={allPicked ? "Clear selection" : "Select all"}
                title={allPicked ? "Clear selection" : "Select all"}
                className={cn("text-muted-foreground animate-in", allPicked && "text-foreground")}
              >
                <CheckCheck />
              </Button>
            )}
          </div>
          <ModeSwitch multiple={multiple} onChange={switchMode} />
          {/* Telegram: its native Back closes the picker, so no X there (the user) */}
          {!isTelegram && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label="Close"
              className="ml-2 rounded-full text-muted-foreground ring-1 ring-border hover:text-foreground"
            >
              <X />
            </Button>
          )}
        </div>

        {/* -mx-1 px-1: room for the tiles' rings, which the scroll box would clip. No scrollbar;
            instead the list fades out at the top and bottom edges (--fade), and the padding of the
            same size keeps the first and last rows clear of the fade when scrolled to the end. */}
        <div
          style={{ maskImage: SCROLL_FADE, WebkitMaskImage: SCROLL_FADE }}
          className="-mx-1 -mt-(--fade) min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-smooth px-1 py-(--fade) [--fade:1rem] [scrollbar-width:none] sm:[--fade:1.5rem] [&::-webkit-scrollbar]:hidden"
        >
          <div className="flex flex-col gap-6 sm:gap-8">
            {groups.map(({ room, devices }) => (
              <section key={room.id} className="flex flex-col gap-3 sm:gap-4">
                <h2 className="text-sm text-muted-foreground animate-in">{roomName(room)}</h2>
                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  {devices.map((d) => (
                    <DeviceTile key={d.id} device={d} picked={picked.includes(d.id)} onClick={() => tap(d.id)} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>

        {/* Picks are already applied; Done only closes. It's there because people look for a way
            to confirm. */}
        {multiple && (
          <Button size="cta" className="pointer-events-auto shrink-0 animate-in" onClick={onClose}>
            Done
          </Button>
        )}
      </div>
    </div>
  );
}

/** Single / Multiple: a small labelled switch. */
function ModeSwitch({ multiple, onChange }: { multiple: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 pr-1 text-sm text-muted-foreground select-none">
      Multiple
      <button
        type="button"
        role="switch"
        aria-checked={multiple}
        onClick={() => onChange(!multiple)}
        className={cn(
          "relative h-5 w-9 shrink-0 rounded-full ring-1 ring-border transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
          multiple ? "bg-foreground" : "bg-muted",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 left-0.5 size-4 rounded-full shadow-sm transition-[translate,background-color]",
            multiple ? "translate-x-4 bg-background" : "bg-muted-foreground",
          )}
        />
      </button>
    </label>
  );
}

/**
 * Same look as the scan list: a picked device has its bulb lit. The power button on the right
 * turns that device on/off without picking it (the user: no need to switch to each one).
 */
function DeviceTile({ device, picked, onClick }: { device: Device; picked: boolean; onClick: () => void }) {
  const on = usePanelStore((s) => !s.off.includes(device.id));
  const setDevicesOn = usePanelStore((s) => s.setDevicesOn);
  // didn't answer `state` when the picker asked
  const silent = usePanelStore((s) => s.silent.includes(device.id));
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
        title={silent ? `${device.id} · not responding` : device.id}
        className="flex h-full min-w-0 flex-1 items-center gap-2.5 rounded-l-xl pl-2.5 text-left outline-none sm:gap-3 sm:pl-3"
      >
        {/* not answering: a small warning on the bulb's corner (beside the name it cut names short) */}
        <span className="relative shrink-0">
          <DeviceIcon lit={picked} />
          {silent && (
            <TriangleAlert
              className="absolute -top-1.5 -right-1.5 size-4 rounded-full bg-card p-0.5 text-amber-500"
              aria-label="Not responding"
            />
          )}
        </span>
        <span className="min-w-0 truncate font-medium">{deviceName(device)}</span>
      </button>
      <button
        type="button"
        aria-pressed={on}
        aria-label={`${deviceName(device)}: ${on ? "turn off" : "turn on"}`}
        title={on ? "Turn off" : "Turn on"}
        onClick={() => {
          vibrate(10);
          setDevicesOn([device.id], !on);
        }}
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
