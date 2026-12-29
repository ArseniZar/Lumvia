import { useState } from "react";
import { setChatTitle } from "@/lib/telegram/bot-api";
import { isApiError, UserError } from "@/lib/telegram/errors";
import { openTelegramLink } from "@/lib/telegram/mini-app";
import { roomLink, roomName, useAppStore, type Room } from "@/store/app-store";
import { useFindDevices } from "./use-find-devices";
import { useRemove } from "./use-remove";
import { useRename } from "./use-rename";

/**
 * Everything a room row shows and does. Renaming changes the channel's title in Telegram
 * (`setChatTitle`); the app's name follows only if it worked. Removing drops its devices too.
 */
export function useRoomRow(room: Room, deviceCount: number) {
  const bot = useAppStore((s) => s.bot);
  const updateRooms = useAppStore((s) => s.updateRooms);
  const removeRoom = useAppStore((s) => s.removeRoom);
  const findDevices = useFindDevices();
  const [menuOpen, setMenuOpen] = useState(false);
  const name = roomName(room);

  const rename = useRename({
    current: room.title,
    submit: async (title) => {
      if (!bot) return;
      try {
        await setChatTitle(bot.token, room.id, title);
      } catch (err) {
        if (isApiError(err) && /rights|admin|forbidden/i.test(err.message))
          throw new UserError("No right to rename. Allow “Change channel info”.");
        throw err;
      }
      updateRooms({ [room.id]: { title } });
    },
  });
  const remove = useRemove(() => removeRoom(room.id));
  const fromMenu = (action: () => void) => () => {
    setMenuOpen(false);
    action();
  };

  return {
    name,
    id: String(room.id),
    warning: room.noPost ? "Bot can't post here. Make it an admin." : null,
    openInTelegram: () => openTelegramLink(roomLink(room)),
    rename,
    remove,
    menu: {
      open: menuOpen,
      setOpen: setMenuOpen,
      findDevices: fromMenu(() => findDevices(room.id)),
      rename: fromMenu(rename.start),
      remove: fromMenu(remove.ask),
    },
    confirmText:
      deviceCount > 0
        ? `Its ${deviceCount === 1 ? "device" : `${deviceCount} devices`} will be removed from the app too. The channel stays.`
        : "The channel in Telegram stays.",
  };
}
