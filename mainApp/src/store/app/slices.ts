// The app store's parts, one per subject. app-store.ts puts them together and persists them.
import type { Bot, Device, Room } from "./models";

export type SetupSlice = {
  /** The user pressed Start once. Kept even when the bot is removed. */
  welcomeSeen: boolean;
  /** The first setup ended (devices were added once). Until then the app reopens on the step the
   * user stopped at, and each step has Back to the previous one. */
  setupDone: boolean;
  bot: Bot | null;
  setWelcomeSeen: () => void;
  setBot: (bot: Bot) => void;
  removeBot: () => void;
};

export type RoomsSlice = {
  rooms: Room[];
  /** The room the Find devices screen scans (and the driven device's room). */
  currentRoomId: number | null;
  /** Adds the room (or refreshes its Telegram data if it exists) and makes it current. */
  addRoom: (room: Omit<Room, "noPost">) => void;
  setCurrentRoom: (id: number) => void;
  /** Updates rooms from a Telegram check (title, link data, noPost). */
  updateRooms: (patch: Record<number, Partial<Room>>) => void;
  /** Removes the room and its devices. */
  removeRoom: (id: number) => void;
};

export type DevicesSlice = {
  devices: Device[];
  /** Devices the control panel drives (one or several at once). */
  selectedDeviceIds: string[];
  /** Device picker mode: taps toggle several devices (Multiple), or a tap picks one. */
  pickMultiple: boolean;
  setPickMultiple: (on: boolean) => void;
  /** Adds devices (a known MAC in the same room gets the new name); the last one becomes selected. */
  addDevices: (devices: Device[]) => void;
  /** Sets the devices the control panel drives; the first one's room becomes current. */
  selectDevices: (ids: string[]) => void;
  removeDevice: (id: string, roomId: number) => void;
  /** The device confirmed its new name (`rename`, or a `state` reply with another name). */
  renameDevice: (id: string, roomId: number, name: string) => void;
};

export type SettingsSlice = {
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

export type AppState = SetupSlice & RoomsSlice & DevicesSlice & SettingsSlice;
type Set = (change: Partial<AppState> | ((s: AppState) => Partial<AppState>)) => void;

/** The old Vue app's five presets plus sky blue. */
export const DEFAULT_PRESETS = ["#ffffff", "#ffa500", "#ff00ff", "#008000", "#8000ff", "#00bfff"];

const sameDevice = (a: Pick<Device, "id" | "roomId">, b: Pick<Device, "id" | "roomId">) => a.id === b.id && a.roomId === b.roomId;

/** After devices are removed: drop gone ids from the selection; if nothing is left, the first device. */
function keepSelection(s: AppState, devices: Device[], rooms: Room[] = s.rooms) {
  let selected = s.selectedDeviceIds.filter((id) => devices.some((d) => d.id === id));
  if (selected.length === 0 && devices.length > 0) selected = [devices[0].id];
  const first = devices.find((d) => d.id === selected[0]);
  return { devices, rooms, selectedDeviceIds: selected, currentRoomId: first?.roomId ?? rooms[0]?.id ?? null };
}

export const setupSlice = (set: Set): SetupSlice => ({
  welcomeSeen: false,
  setupDone: false,
  bot: null,
  setWelcomeSeen: () => set({ welcomeSeen: true }),
  setBot: (bot) => set({ bot }),
  removeBot: () => set({ bot: null }),
});

export const roomsSlice = (set: Set): RoomsSlice => ({
  rooms: [],
  currentRoomId: null,
  addRoom: ({ id, title, username, inviteLink }) =>
    set((s) => ({
      rooms: s.rooms.some((r) => r.id === id)
        ? s.rooms.map((r) => (r.id === id ? { ...r, title, username, inviteLink, noPost: undefined } : r))
        : [...s.rooms, { id, title, username, inviteLink }],
      currentRoomId: id,
    })),
  setCurrentRoom: (id) => set({ currentRoomId: id }),
  updateRooms: (patch) => set((s) => ({ rooms: s.rooms.map((r) => (patch[r.id] ? { ...r, ...patch[r.id] } : r)) })),
  removeRoom: (id) =>
    set((s) =>
      keepSelection(
        s,
        s.devices.filter((d) => d.roomId !== id),
        s.rooms.filter((r) => r.id !== id),
      ),
    ),
});

export const devicesSlice = (set: Set): DevicesSlice => ({
  devices: [],
  selectedDeviceIds: [],
  pickMultiple: false,
  // single mode never drives several devices: turning it off keeps the last picked one
  setPickMultiple: (on) =>
    set((s) => (on || s.selectedDeviceIds.length <= 1 ? { pickMultiple: on } : { pickMultiple: on, selectedDeviceIds: s.selectedDeviceIds.slice(-1) })),
  addDevices: (found) =>
    set((s) => {
      if (found.length === 0) return {};
      const kept = s.devices.filter((d) => !found.some((f) => sameDevice(d, f)));
      // found again: the reported name is refreshed, an in-app name stays
      const withAlias = found.map((f) => ({ ...f, alias: s.devices.find((d) => sameDevice(d, f))?.alias }));
      return { devices: [...kept, ...withAlias], selectedDeviceIds: [found[found.length - 1].id], setupDone: true };
    }),
  selectDevices: (ids) =>
    set((s) => {
      const first = s.devices.find((d) => d.id === ids[0]);
      return first ? { selectedDeviceIds: ids, currentRoomId: first.roomId } : {};
    }),
  removeDevice: (id, roomId) => set((s) => keepSelection(s, s.devices.filter((d) => !sameDevice(d, { id, roomId })))),
  renameDevice: (id, roomId, name) =>
    set((s) => ({ devices: s.devices.map((d) => (sameDevice(d, { id, roomId }) ? { ...d, name, alias: undefined } : d)) })),
});

export const settingsSlice = (set: Set): SettingsSlice => ({
  vibration: true,
  setVibration: (on) => set({ vibration: on }),
  autoSync: true,
  setAutoSync: (on) => set({ autoSync: on }),
  phonePresets: true,
  setPhonePresets: (on) => set({ phonePresets: on }),
  presets: DEFAULT_PRESETS,
  setPreset: (index, hex) => set((s) => ({ presets: s.presets.map((p, i) => (i === index ? hex : p)) })),
});
