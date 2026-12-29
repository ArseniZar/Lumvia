import { useRef, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import { FROM_SETTINGS, isFromSettings } from "@/app/back";
import { VT } from "@/lib/nav-transition";
import { parseChannelRef } from "@/lib/telegram/channel-ref";
import { CHANNEL_ERRORS, checkChannel } from "@/lib/telegram/rooms";
import { useRequest } from "@/lib/use-request";
import { useAppStore } from "@/store/app-store";

/**
 * Add a room: the channel field, its checks (a channel, the bot can post there) and where to go
 * next (the device search). From Settings: Back, and after the search back to Settings. First
 * setup: back from the search, the room chosen before is in the field, and choosing another one
 * replaces it (no stray room from a wrong try). Nothing is added before the checks pass.
 */
export function useAddRoom() {
  const navigate = useNavigate();
  const fromSettings = isFromSettings(useLocation().state);
  const bot = useAppStore((s) => s.bot)!;
  const addRoom = useAppStore((s) => s.addRoom);
  const removeRoom = useAppStore((s) => s.removeRoom);
  const rooms = useAppStore((s) => s.rooms);
  const firstSetup = useAppStore((s) => !s.setupDone) && !fromSettings;
  const current = useAppStore((s) => s.rooms.find((r) => r.id === s.currentRoomId));
  const [value, setValue] = useState(firstSetup && current ? (current.username ? `@${current.username}` : String(current.id)) : "");
  const request = useRequest(CHANNEL_ERRORS);
  const inputRef = useRef<HTMLInputElement>(null);

  const change = (text: string) => {
    setValue(text);
    request.clearError();
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const ref = parseChannelRef(value);
    if ("error" in ref) return request.setError(ref.error);
    const room = await request.run(() => checkChannel(bot.token, bot.id, ref.chatId));
    if (!room) return;
    addRoom(room);
    if (firstSetup) for (const r of rooms) if (r.id !== room.id) removeRoom(r.id);
    // first setup: pushed, so Back returns here; from Settings: replaced, so Back goes to Settings
    if (fromSettings) navigate("/setup/devices", { ...VT, replace: true, state: FROM_SETTINGS });
    else navigate("/setup/devices", VT);
  };

  return { value, change, submit, inputRef, error: request.error, checking: request.pending };
}
