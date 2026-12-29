import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { useShallow } from "zustand/react/shallow";
import { hexToHsv, hsvToHex, textOn, type Hsv } from "@/lib/color";
import { vibrate, vibrateSelection } from "@/lib/haptics";
import { VT } from "@/lib/nav-transition";
import { LG, useMediaQuery } from "@/lib/use-media-query";
import { deviceName, roomName, useAppStore, useDrivenIds } from "@/store/app-store";
import { usePanelStore, useSelectedPower } from "@/store/panel-store";
import { PICKER_FADE_MS } from "../ui/DevicePickerView";
import { slotForColor, visiblePresets } from "../ui/PresetRow";
import { useDeviceSync } from "./use-device-sync";
import { useHexEdit } from "./use-hex-edit";

/**
 * The control panel: the color (wheel, brightness, presets, custom slot), power, the devices it
 * drives (header + picker) and the sync with them. ControlScreen only shows what this returns.
 */
export function useControlPanel() {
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


  const pickPreset = (i: number) => {
    if (active !== i) vibrateSelection();
    setOn(true);
    setHsv(hexToHsv(presets[i], hsv));
    setActive(i);
    touchColor();
  };
  // the saved preset pops to confirm (`n` bumps so it replays on every save)
  const [popped, setPopped] = useState<{ index: number; n: number } | null>(null);
  const savePreset = (i: number) => {
    setPreset(i, hex);
    setActive(i);
    setPopped((s) => ({ index: i, n: (s?.n ?? 0) + 1 }));
    vibrate(15);
  };
  const pickCustom = () => {
    if (active !== "custom") vibrateSelection();
    setOn(true);
    setHsv(custom);
    setActive("custom");
    touchColor();
  };

  const customHex = hsvToHex(custom);
  const customEdit = useHexEdit({ hex: customHex, onSelect: pickCustom, onChange: (h) => fromWheel(hexToHsv(h, custom)) });

  return {
    hasDevice: !!device,
    findDevices: () => navigate("/setup/devices", VT),
    title: selected.length > 1 ? `${selected.length} devices` : device ? deviceName(device) : "",
    /** Several devices: their names; one: its room. */
    subtitle: selected.length > 1 ? selected.map(deviceName).join(", ") : room ? roomName(room) : "",
    several: selected.length > 1,
    autoSync,
    syncNow,
    syncing,
    on,
    toggle,
    hex,
    iconColor,
    hsv,
    fromWheel,
    phonePresets,
    presets,
    selectedPreset: active === "custom" ? null : active,
    pickPreset,
    savePreset,
    popped,
    custom: { hex: customHex, textColor: textOn(custom), selected: active === "custom", edit: customEdit },
    picker: {
      mounted: pickerMounted,
      closing: !picking,
      open: openPicker,
      close: closePicker,
      rooms,
      devices,
      selectedIds: selected.map((d) => d.id),
      multiple: pickMultiple,
      setMultiple: setPickMultiple,
      done: apply,
      pick: selectDevices,
    },
  };
}
