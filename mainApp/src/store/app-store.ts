import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import { usePanelStore } from "@/store/panel-store";

export type Bot = {
  token: string;
  id: number;
};

/** A room is a Telegram channel where the app bot is an admin. */
export type Room = {
  /** Telegram chat id, e.g. -1001234567890 */
  id: number;
  /** Channel title from Telegram, refreshed from getChat. Renaming changes it in Telegram. */
  title: string;
  /** The app bot can't post here (not an admin with "Post messages", or the check failed). Set
   * when the token changes and by the check Settings runs; shown as a warning there. */
  noPost?: boolean;
  /** Public channel @username (from getChat), for the "open in Telegram" link. */
  username?: string;
  /** Private channel's invite link (getChat gives it when the bot may invite). */
  inviteLink?: string;
};

export const roomName = (room: Room) => room.title;

/**
 * t.me link that opens the room's channel: @username, else the invite link, else the private
 * post link form t.me/c/<id without -100>/1 (works for members of the channel).
 */
export function roomLink(room: Room) {
  if (room.username) return `https://t.me/${room.username}`;
  if (room.inviteLink) return room.inviteLink;
  return `https://t.me/c/${String(room.id).replace(/^-100/, "")}/1`;
}

/** A controller found by `scan` in a room. Color state comes with the control panel. */
export type Device = {
  /** MAC address from the scan reply. */
  id: string;
  roomId: number;
  /** Name the device reported (`info.name`). */
  name: string;
  /** Name set in the app before the firmware could rename; overrides `name`. Renaming now goes
   * to the device (`rename`) and clears it; only data saved earlier still has one. */
  alias?: string;
};

export const deviceName = (device: Device) => device.alias ?? device.name;

type AppState = {
  /** The user pressed Start once. Kept even when the bot is removed. */
  welcomeSeen: boolean;
  /** The first setup ended (devices were added once). Until then the app reopens on the step the
   * user stopped at, and each step has Back to the previous one. */
  setupDone: boolean;
  bot: Bot | null;
  rooms: Room[];
  currentRoomId: number | null;
  devices: Device[];
  /** Devices the control panel drives (one or several at once). */
  selectedDeviceIds: string[];
  setWelcomeSeen: () => void;
  setBot: (bot: Bot) => void;
  removeBot: () => void;
  /** Adds the room (or refreshes its Telegram title if it exists) and makes it current. */
  addRoom: (room: Omit<Room, "noPost">) => void;
  /** The room the Find devices screen scans. */
  setCurrentRoom: (id: number) => void;
  /** Adds devices (a known MAC in the same room gets the new name); the last one becomes selected. */
  addDevices: (devices: Device[]) => void;
  /** Device chooser mode: several devices at once (Done applies), or one (a tap applies). */
  pickMultiple: boolean;
  setPickMultiple: (on: boolean) => void;
  /** Sets the devices the control panel drives; the first one's room becomes current. */
  selectDevices: (ids: string[]) => void;
  /** Updates rooms from a Telegram check (title, link data, noPost). */
  updateRooms: (patch: Record<number, Partial<Room>>) => void;
  /** Removes the room and its devices. */
  removeRoom: (id: number) => void;
  removeDevice: (id: string, roomId: number) => void;
  /** Sets the device's in-app name; an empty one brings back the name it reported. */
  /** The device confirmed its new name (`rename` reply). */
  renameDevice: (id: string, roomId: number, name: string) => void;
  /** Short vibrations on presses (power, saving a preset). Settings → Vibration. */
  vibration: boolean;
  setVibration: (on: boolean) => void;
  /** Ask the driven device for its state every POLL_MS (Settings → Auto sync). Off saves
   * Telegram's ~20 messages a minute per channel; Control then has a manual sync button. The
   * state is still asked on open and on switching devices. */
  autoSync: boolean;
  setAutoSync: (on: boolean) => void;
  /** Phones: the row of presets under the custom slot (off gives the wheel more room). Settings → Presets. */
  phonePresets: boolean;
  setPhonePresets: (on: boolean) => void;
  /** Six preset colors (`#rrggbb`), shared by all devices, kept on this device only. */
  presets: string[];
  setPreset: (index: number, hex: string) => void;
};

/** The old Vue app's five presets plus sky blue. */
const DEFAULT_PRESETS = ["#ffffff", "#ffa500", "#ff00ff", "#008000", "#8000ff", "#00bfff"];

// The old Vue app stored "bot" and "devices" in an incompatible format: drop them.
// Only these keys: on GitHub Pages every repo of the account shares one origin, so
// localStorage.clear() would wipe other projects' data. Removing a missing key is a no-op.
for (const key of ["bot", "devices"]) localStorage.removeItem(key);

const sameDevice = (a: Device, b: Device) => a.id === b.id && a.roomId === b.roomId;

/** After devices are removed: drop gone ids from the selection; if nothing is left, the first device. */
function keepSelection(s: AppState, devices: Device[], rooms: Room[] = s.rooms) {
  let selected = s.selectedDeviceIds.filter((id) => devices.some((d) => d.id === id));
  if (selected.length === 0 && devices.length > 0) selected = [devices[0].id];
  const first = devices.find((d) => d.id === selected[0]);
  return { devices, rooms, selectedDeviceIds: selected, currentRoomId: first?.roomId ?? rooms[0]?.id ?? null };
}

// Real app: localStorage "lumvia". `pnpm dev:mock`: sessionStorage "lumvia-mock", so the
// fake setup never touches real data and every new tab starts from Welcome.
const isMock = import.meta.env.MODE === "mock";
export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      welcomeSeen: false,
      setupDone: false,
      bot: null,
      rooms: [],
      currentRoomId: null,
      devices: [],
      selectedDeviceIds: [],
      pickMultiple: false,
      // single mode never drives several devices: turning it off keeps the last picked one
      setPickMultiple: (on) =>
        set((s) => (on || s.selectedDeviceIds.length <= 1 ? { pickMultiple: on } : { pickMultiple: on, selectedDeviceIds: s.selectedDeviceIds.slice(-1) })),
      vibration: true,
      setVibration: (on) => set({ vibration: on }),
      autoSync: true,
      setAutoSync: (on) => set({ autoSync: on }),
      phonePresets: true,
      setPhonePresets: (on) => set({ phonePresets: on }),
      presets: DEFAULT_PRESETS,
      setPreset: (index, hex) => set((s) => ({ presets: s.presets.map((p, i) => (i === index ? hex : p)) })),
      addDevices: (found) =>
        set((s) => {
          if (found.length === 0) return {};
          const kept = s.devices.filter((d) => !found.some((f) => sameDevice(d, f)));
          // found again: the reported name is refreshed, an in-app name stays
          const withAlias = found.map((f) => ({ ...f, alias: s.devices.find((d) => sameDevice(d, f))?.alias }));
          return {
            devices: [...kept, ...withAlias],
            selectedDeviceIds: [found[found.length - 1].id],
            setupDone: true,
          };
        }),
      selectDevices: (ids) =>
        set((s) => {
          const first = s.devices.find((d) => d.id === ids[0]);
          return first ? { selectedDeviceIds: ids, currentRoomId: first.roomId } : {};
        }),
      setWelcomeSeen: () => set({ welcomeSeen: true }),
      setBot: (bot) => set({ bot }),
      removeBot: () => set({ bot: null }),
      updateRooms: (patch) => set((s) => ({ rooms: s.rooms.map((r) => (patch[r.id] ? { ...r, ...patch[r.id] } : r)) })),
      removeRoom: (id) =>
        set((s) =>
          keepSelection(
            s,
            s.devices.filter((d) => d.roomId !== id),
            s.rooms.filter((r) => r.id !== id),
          ),
        ),
      renameDevice: (id, roomId, name) =>
        set((s) => ({
          devices: s.devices.map((d) => (d.id === id && d.roomId === roomId ? { ...d, name, alias: undefined } : d)),
        })),
      removeDevice: (id, roomId) => set((s) => keepSelection(s, s.devices.filter((d) => !sameDevice(d, { id, roomId, name: "" })))),
      setCurrentRoom: (id) => set({ currentRoomId: id }),
      addRoom: ({ id, title, username, inviteLink }) =>
        set((s) => ({
          rooms: s.rooms.some((r) => r.id === id)
            ? s.rooms.map((r) => (r.id === id ? { ...r, title, username, inviteLink, noPost: undefined } : r))
            : [...s.rooms, { id, title, username, inviteLink }],
          currentRoomId: id,
        })),
    }),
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
