import { useCallback, useEffect, useState } from "react";
import { RefreshCw, TriangleAlert } from "lucide-react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Button } from "@/components/ui/button";
import { LG, useMediaQuery } from "@/lib/use-media-query";
import { PHONE_WHEEL_W, PHONE_WHEEL_W_NO_PRESETS } from "@/lib/layout";
import { cn } from "@/lib/utils";
import { vibrateSelection } from "@/lib/haptics";
import { hexToHsv, hsvToHex, textOn, type Hsv } from "@/lib/color";
import { deviceName, roomName, useAppStore, useDrivenIds } from "@/store/app-store";
import { useShallow } from "zustand/react/shallow";
import { usePanelStore, useSelectedPower } from "@/store/panel-store";
import { BrightnessSlider } from "./BrightnessSlider";
import { ColorWheel } from "./ColorWheel";
import { CustomSwatch } from "./CustomSwatch";
import { DevicePicker, PICKER_FADE_MS } from "./DevicePicker";
import { PowerButton } from "./PowerButton";
import { PresetRow, slotForColor, visiblePresets } from "./PresetRow";
import { useDeviceSync } from "./use-device-sync";
import { VT } from "@/lib/nav-transition";

export function ControlScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const rooms = useAppStore((s) => s.rooms);
  const devices = useAppStore((s) => s.devices);
  const selectedIds = useAppStore((s) => s.selectedDeviceIds);
  const selectDevices = useAppStore((s) => s.selectDevices);
  const pickMultiple = useAppStore((s) => s.pickMultiple);
  const setPickMultiple = useAppStore((s) => s.setPickMultiple);
  const presets = useAppStore((s) => s.presets);
  const setPreset = useAppStore((s) => s.setPreset);
  // hsv = the color the panel sets; custom = the custom slot's own color (what the wheel made);
  // active = which slot hsv comes from. The wheel always works on the custom slot.
  // in panel-store, so it survives switching pages
  const { hsv, custom, active, setHsv, setCustom, setActive } = usePanelStore(
    useShallow((s) => ({
      hsv: s.hsv,
      custom: s.custom,
      active: s.active,
      setHsv: s.setHsv,
      setCustom: s.setCustom,
      setActive: s.setActive,
    })),
  );
  // Off dims the controls; touching any of them turns the light back on (like Hue).
  // Shared with the phone tab bar, whose middle button is the power button here.
  const drivenIds = useDrivenIds();
  const { on, setOn, toggle } = useSelectedPower(drivenIds);
  const setAccent = usePanelStore((s) => s.setAccent);
  const dimmed = cn("transition-opacity duration-200", !on && "opacity-40");
  const hex = hsvToHex(hsv);
  const iconColor = textOn(hsv);
  const accent = hsvToHex({ ...hsv, v: 1 });
  useEffect(() => setAccent(accent), [accent, setAccent]);
  // Phones show only the first PHONE_PRESETS presets, or none when presets are off (Settings).
  // A preset that is active but not shown (picked on a monitor, presets turned off) hands its
  // color to custom, which becomes active (the user: a hidden preset is never the active slot).
  const wide = useMediaQuery(LG);
  const phonePresets = useAppStore((s) => s.phonePresets);
  const shownPresets = visiblePresets(wide, phonePresets);
  useEffect(() => {
    if (typeof active === "number" && active >= shownPresets) {
      setCustom(hsv);
      setActive("custom");
    }
  }, [active, shownPresets, hsv, setCustom, setActive]);
  // Devices ⇄ panel: their state comes in (a color equal to a shown preset selects it, else it
  // goes to custom), the user's changes go out (see use-device-sync).
  const autoSync = useAppStore((s) => s.autoSync);
  const { touchColor, askAll, syncNow, syncing } = useDeviceSync({
    drivenIds,
    color: () => hex,
    onRemoteColor: (remote) => {
      // same color as the panel already shows: keep everything (no jump, keep the active slot)
      if (remote.toLowerCase() === hex.toLowerCase()) return;
      const next = hexToHsv(remote, hsv);
      const slot = slotForColor(remote, presets, shownPresets);
      setHsv(next);
      if (slot === "custom") setCustom(next);
      setActive(slot);
    },
  });
  const fromWheel = (c: Hsv) => {
    setOn(true);
    setHsv(c);
    setCustom(c);
    setActive("custom");
    touchColor();
  };

  // the panel drives these; with nothing (or only removed devices) selected, the first device
  const picked = devices.filter((d) => selectedIds.includes(d.id)).slice(pickMultiple ? 0 : -1);
  const selected = picked.length > 0 ? picked : devices.slice(0, 1);
  const silent = usePanelStore((s) => selected.some((d) => s.silent.includes(d.id)));
  const device = selected[0];
  const room = device && rooms.find((r) => r.id === device.roomId);

  // The chooser is a history entry (?pick), so back (browser or Telegram's) closes it.
  const picking = params.has("pick");
  // the picker shows every device's on/off: ask them all when it opens (the user)
  useEffect(() => {
    if (picking) askAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picking]);
  // stays mounted for the fade-out after ?pick is gone
  const [pickerMounted, setPickerMounted] = useState(picking);
  useEffect(() => {
    if (picking) return setPickerMounted(true);
    const t = setTimeout(() => setPickerMounted(false), PICKER_FADE_MS);
    return () => clearTimeout(t);
  }, [picking]);
  const openPicker = () => navigate({ search: "?pick" });
  const closePicker = useCallback(() => {
    // opened straight from a link: there is nothing in-app to go back to
    if (location.key === "default") navigate({ search: "" }, { replace: true });
    else navigate(-1);
  }, [location.key, navigate]);
  const apply = (ids: string[]) => {
    selectDevices(ids);
    closePicker();
  };

  if (!device) {
    return (
      <div className="flex flex-1 flex-col justify-center gap-6">
        <ScreenHeader title="No devices yet" />
        <Button size="cta" onClick={() => navigate("/setup/devices", VT)}>
          Find devices
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col justify-center gap-6">
      <ScreenHeader
        wordmark={false}
        className="select-none"
        // the stage light takes the light's color while it's on
        glow={on ? hex : null}
        title={
          <button
            type="button"
            onClick={openPicker}
            aria-haspopup="dialog"
            // plain text, no button look (the user's choice); only a dim on press
            // invisible padding widens the tap area; -my-2 keeps the layout as plain text
            className="-my-2 inline-flex max-w-full items-center rounded-xl px-6 py-2 transition-opacity outline-none hover:opacity-80 focus-visible:ring-3 focus-visible:ring-ring/50 active:opacity-60"
          >
            {/* a driven device didn't answer: ⚠ hanging right of the name, so the name stays centered */}
            <span className="relative inline-flex min-w-0">
              <span className="truncate">{selected.length > 1 ? `${selected.length} devices` : deviceName(device)}</span>
              {silent && (
                <TriangleAlert
                  className="absolute top-1/2 left-full ml-2 size-4 -translate-y-1/2 text-amber-500 sm:size-5"
                  aria-label="Not responding"
                />
              )}
            </span>
          </button>
        }
        subtitle={
          <span className="relative inline-flex max-w-full">
            {selected.length > 1 ? (
              <span className="line-clamp-2 max-lg:text-xs">{selected.map(deviceName).join(", ")}</span>
            ) : (
              room && <span className="block truncate max-lg:text-xs">{roomName(room)}</span>
            )}
            {/* Auto sync off: sync by hand. Hangs right of the subtitle, so the text stays centered. */}
            {!autoSync && (
              <button
                type="button"
                onClick={syncNow}
                disabled={syncing}
                aria-label="Sync now"
                title="Sync now"
                className="absolute top-1/2 left-full ml-1 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:text-foreground"
              >
                <RefreshCw className={cn("size-3.5", syncing && "animate-spin")} />
              </button>
            )}
          </span>
        }
      />

      {/* Phones: one column. From lg the panel breaks out of the shell's narrow column into two:
          wheel + brightness on the left, custom + square presets (2×2) on the right (a phone
          column blown up on a monitor looked empty). */}
      <div className="content-column flex flex-col items-center gap-6 lg:w-[48rem] lg:max-w-none lg:flex-row lg:justify-center lg:gap-16">
        {/* data-nav-left: the desktop menu sits left of the wheel (see TabBar) */}
        <div data-nav-left className={cn("flex w-full max-w-72 flex-col items-center gap-6 lg:max-w-96 lg:gap-8", dimmed)}>
          <ColorWheel
            hsv={hsv}
            onChange={fromWheel}
            className={cn(phonePresets ? PHONE_WHEEL_W : PHONE_WHEEL_W_NO_PRESETS, "lg:w-full")}
          />
          <BrightnessSlider hsv={hsv} onChange={fromWheel} className="w-full" />
        </div>
        <div className="flex w-full max-w-72 flex-col items-center gap-8 lg:max-w-60 lg:gap-10">
        {/* the desktop menu takes its size from this block (see TabBar) */}
        <div data-nav-anchor className="w-full">
        <PresetRow
          hideOnPhone={!phonePresets}
          className={cn("w-full", dimmed)}
          presets={presets}
          selected={active === "custom" ? null : active}
          onPick={(i) => {
            if (active !== i) vibrateSelection();
            setOn(true);
            setHsv(hexToHsv(presets[i], hsv));
            setActive(i);
            touchColor();
          }}
          onSave={(i) => {
            setPreset(i, hex);
            setActive(i);
          }}
        >
          <CustomSwatch
            // phones: first (above the presets); from lg: last, below them
            className="col-span-full -order-1 lg:order-none lg:mt-2"
            hex={hsvToHex(custom)}
            textColor={textOn(custom)}
            selected={active === "custom"}
            onSelect={() => {
              if (active !== "custom") vibrateSelection();
              setOn(true);
              setHsv(custom);
              setActive("custom");
              touchColor();
            }}
            onChange={(h) => fromWheel(hexToHsv(h, custom))}
          />
        </PresetRow>
        </div>
        <PowerButton
          on={on}
          hex={hex}
          iconColor={iconColor}
          onToggle={toggle}
          // phones: the power button is the tab bar's middle button
          className="max-lg:hidden"
        />
        </div>
      </div>


      {pickerMounted && (
        <DevicePicker
          closing={!picking}
          rooms={rooms}
          devices={devices}
          selectedIds={selected.map((d) => d.id)}
          multiple={pickMultiple}
          onMultipleChange={setPickMultiple}
          onDone={apply}
          onPick={selectDevices}
          onClose={closePicker}
        />
      )}
    </div>
  );
}
