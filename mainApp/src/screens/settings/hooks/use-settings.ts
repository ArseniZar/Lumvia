import { useNavigate } from "react-router";
import { useShallow } from "zustand/react/shallow";
import { FROM_SETTINGS } from "@/app/back";
import { VT } from "@/lib/nav-transition";
import { roomName, useAppStore } from "@/store/app-store";
import type { SettingsPageId } from "../parts/SettingsPages";
import { maskToken } from "./use-token-row";

/** Opening a Settings page: phones push it (Back returns), the monitor replaces (pages are tabs). */
export function useOpenSettingsPage(wide: boolean) {
  const navigate = useNavigate();
  return (page: SettingsPageId) => navigate(`/settings/${page}`, wide ? { replace: true } : VT);
}

/** What the Settings list shows (values) and its switches. */
export function useSettingsNav() {
  return useAppStore(
    useShallow((s) => ({
      tokenEnd: maskToken(s.bot!.token).slice(-6),
    roomCount: s.rooms.length,
    roomsNeedAttention: s.rooms.some((r) => r.noPost),
    deviceCount: s.devices.length,
    phonePresets: s.phonePresets,
    setPhonePresets: s.setPhonePresets,
    vibration: s.vibration,
    setVibration: s.setVibration,
      autoSync: s.autoSync,
      setAutoSync: s.setAutoSync,
    })),
  );
}

/** Rooms page: each room with its device count, and Add room. */
export function useRoomsBody() {
  const navigate = useNavigate();
  const rooms = useAppStore((s) => s.rooms);
  const devices = useAppStore((s) => s.devices);
  return {
    rooms: rooms.map((room) => ({ room, deviceCount: devices.filter((d) => d.roomId === room.id).length })),
    addRoom: () => navigate("/setup/room", { ...VT, state: FROM_SETTINGS }),
  };
}

/** Devices page: devices grouped by room (every room, even an empty one). */
export function useDevicesBody() {
  const rooms = useAppStore((s) => s.rooms);
  const devices = useAppStore((s) => s.devices);
  return rooms.map((room) => ({ id: room.id, name: roomName(room), devices: devices.filter((d) => d.roomId === room.id) }));
}
