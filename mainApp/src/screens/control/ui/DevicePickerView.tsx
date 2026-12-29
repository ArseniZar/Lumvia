import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { roomName } from "@/store/app-store";
import type { useDevicePicker } from "../hooks/use-device-picker";
import { DeviceTile } from "./DeviceTile";
import { PickerHeader } from "./PickerHeader";

/** How long the chooser takes to fade in and out; the parent keeps it mounted that long after closing. */
export const PICKER_FADE_MS = 200;

const SCROLL_FADE =
  "linear-gradient(to bottom, transparent, black var(--fade), black calc(100% - var(--fade)), transparent)";

/**
 * Full-screen device chooser over the control panel, grouped by room. Two modes (a switch at the
 * top, remembered): Single, where a tap on a tile applies it and closes, and Multiple, where taps
 * pick or unpick and apply at once (closing keeps what is picked, Done only closes; unpicking
 * everything keeps the last device). The page behind is blurred and can't be touched: a tap on
 * the blur, Escape or back closes it. State and taps: useDevicePicker.
 */
export function DevicePickerView(props: ReturnType<typeof useDevicePicker>) {
  const { closing, visible, groups, picked, allPicked, multiple, tap, toggleAll, switchMode, onClose, showClose, isOn, togglePower } = props;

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
        <PickerHeader
          multiple={multiple}
          allPicked={allPicked}
          showClose={showClose}
          onToggleAll={toggleAll}
          onSwitchMode={switchMode}
          onClose={onClose}
        />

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
                    <DeviceTile
                      key={d.id}
                      device={d}
                      picked={picked.includes(d.id)}
                      on={isOn(d.id)}
                      onClick={() => tap(d.id)}
                      onTogglePower={() => togglePower(d.id)}
                    />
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
