import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { hexToHsv, type Hsv } from "@/lib/color";

/**
 * On/off per device and the light's look, shared by the control screen, the device picker (a
 * power button on every tile) and the phone tab bar (its middle button is the power button on
 * Control). On/off is not persisted: it comes from the devices (`state`, see use-device-sync).
 * The panel's color is (localStorage "lumvia-panel"): after a reload the panel shows the last
 * color at once instead of a default that jumps when the device answers (the user).
 */
type PanelState = {
  /** The control panel's color, kept while you switch pages (the user: it reset and jumped
   * every time). hsv = the color set; custom = the custom slot's own color; active = which slot
   * hsv comes from. */
  hsv: Hsv;
  custom: Hsv;
  active: "custom" | number;
  setHsv: (hsv: Hsv) => void;
  setCustom: (custom: Hsv) => void;
  setActive: (active: "custom" | number) => void;
  /** Devices that are off; every other device counts as on. */
  off: string[];
  /** The current color at full brightness: the tab bar's power icon is drawn in it (a dim color
   * would vanish on the dark bar). */
  accent: string;
  /** Devices that didn't answer `state` (their picker tile shows a warning). */
  silent: string[];
  setSilent: (id: string, silent: boolean) => void;
  /** `remote`: the change came from a device's `state` (not sent back to it). */
  setDevicesOn: (ids: string[], on: boolean, remote?: boolean) => void;
  setAccent: (accent: string) => void;
};

/** The user switched these devices on/off (the sync sends it to them). */
type PowerListener = (ids: string[]) => void;
const powerListeners = new Set<PowerListener>();
export function onUserPower(listener: PowerListener) {
  powerListeners.add(listener);
  return () => void powerListeners.delete(listener);
}

const isMock = import.meta.env.MODE === "mock";
export const usePanelStore = create<PanelState>()(
  persist(
    (set) => ({
      hsv: hexToHsv("#ff8800"),
      custom: hexToHsv("#ff8800"),
      active: "custom",
      setHsv: (hsv) => set({ hsv }),
      setCustom: (custom) => set({ custom }),
      setActive: (active) => set({ active }),
      off: [],
      silent: [],
      setSilent: (id, silent) =>
        set((s) =>
          silent === s.silent.includes(id)
            ? s
            : { silent: silent ? [...s.silent, id] : s.silent.filter((x) => x !== id) },
        ),
      accent: "#ff8800",
      setDevicesOn: (ids, on, remote) => {
        set((s) => ({ off: on ? s.off.filter((id) => !ids.includes(id)) : [...new Set([...s.off, ...ids])] }));
        if (!remote) for (const listener of powerListeners) listener(ids);
      },
      setAccent: (accent) => set({ accent }),
    }),
    {
      name: isMock ? "lumvia-panel-mock" : "lumvia-panel",
      storage: createJSONStorage(() => (isMock ? sessionStorage : localStorage)),
      partialize: (s) => ({ hsv: s.hsv, custom: s.custom, active: s.active, accent: s.accent }),
    },
  ),
);

/**
 * Power of the selected devices, for the panel's button: on if any of them is on. Pressing it
 * turns them all off then, otherwise all on.
 */
export function useSelectedPower(selectedIds: string[]) {
  const off = usePanelStore((s) => s.off);
  const setDevicesOn = usePanelStore((s) => s.setDevicesOn);
  const on = selectedIds.some((id) => !off.includes(id));
  return {
    on,
    setOn: (value: boolean) => setDevicesOn(selectedIds, value),
    toggle: () => setDevicesOn(selectedIds, !on),
  };
}
