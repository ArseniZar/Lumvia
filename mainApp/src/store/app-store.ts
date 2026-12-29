import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import { usePanelStore } from "@/store/panel-store";
import { DEFAULT_PRESETS, devicesSlice, roomsSlice, settingsSlice, setupSlice, type AppState } from "./app/slices";

export * from "./app/models";
export type { AppState } from "./app/slices";

// The old Vue app stored "bot" and "devices" in an incompatible format: drop them.
// Only these keys: on GitHub Pages every repo of the account shares one origin, so
// localStorage.clear() would wipe other projects' data. Removing a missing key is a no-op.
for (const key of ["bot", "devices"]) localStorage.removeItem(key);

// Real app: localStorage "lumvia". `pnpm dev:mock`: sessionStorage "lumvia-mock", so the
// fake setup never touches real data and every new tab starts from Welcome.
const isMock = import.meta.env.MODE === "mock";
export const useAppStore = create<AppState>()(
  persist(
    (set) => ({ ...setupSlice(set), ...roomsSlice(set), ...devicesSlice(set), ...settingsSlice(set) }),
    {
      name: isMock ? "lumvia-mock" : "lumvia",
      storage: createJSONStorage(() => (isMock ? sessionStorage : localStorage)),
      // 3: the number of presets changed (5 → 4 → 6): keep the saved ones, fill up with defaults
      version: 3,
      migrate: (state) => {
        const s = state as Partial<AppState>;
        if (s.presets) s.presets = DEFAULT_PRESETS.map((d, i) => s.presets![i] ?? d);
        return s as AppState;
      },
      // saved data where Multiple is off but several devices are selected (older versions):
      // keep the last one, like turning Multiple off does
      merge: (saved, current) => {
        const s = { ...current, ...(saved as Partial<AppState>) };
        if (!s.pickMultiple && s.selectedDeviceIds.length > 1) s.selectedDeviceIds = s.selectedDeviceIds.slice(-1);
        // saved before setupDone existed: devices mean the setup was finished
        if (s.devices.length > 0) s.setupDone = true;
        return s;
      },
    },
  ),
);

/** Ids the control panel drives: the selection (devices that still exist), else the first device. */
export function useDrivenIds() {
  return useAppStore(
    useShallow((s) => {
      const ids = s.selectedDeviceIds.filter((id) => s.devices.some((d) => d.id === id));
      if (ids.length === 0) return s.devices.slice(0, 1).map((d) => d.id);
      return s.pickMultiple ? ids : ids.slice(-1);
    }),
  );
}

/**
 * Forgets everything Lumvia stored (its own key only, never localStorage.clear()) and starts
 * again from Welcome. A reload, so no screen or in-memory state outlives the data.
 */
export function deleteAllData() {
  useAppStore.persist.clearStorage();
  usePanelStore.persist.clearStorage();
  localStorage.removeItem("lumvia-nav-box");
  window.location.hash = "#/welcome";
  window.location.reload();
}
