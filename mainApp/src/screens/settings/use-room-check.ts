import { useEffect } from "react";
import { getChat, getChatMember } from "@/lib/telegram/bot-api";
import { useAppStore, type Room } from "@/store/app-store";

/** Can this bot post in the room? (admin + "Post messages"; any error counts as no). */
export async function canPost(token: string, botId: number, roomId: number) {
  try {
    const m = await getChatMember(token, roomId, botId);
    return m.status === "administrator" && !!m.can_post_messages;
  } catch {
    return false;
  }
}

/**
 * Checks every room with the current bot when Settings opens: can it still post (warning in
 * Settings if not), and the channel's current title (renamed in Telegram directly). A failed
 * getChat leaves the title as it is.
 */
export function useRoomCheck() {
  const bot = useAppStore((s) => s.bot);
  const roomIds = useAppStore((s) => s.rooms.map((r) => r.id).join());

  useEffect(() => {
    if (!bot || !roomIds) return;
    let alive = true;
    const ids = roomIds.split(",").map(Number);
    Promise.all(
      ids.map(async (id) => {
        const patch: Partial<Room> = { noPost: !(await canPost(bot.token, bot.id, id)) || undefined };
        try {
          const chat = await getChat(bot.token, id);
          if (chat.type === "channel") patch.title = chat.title;
        } catch {
          // keep the stored title
        }
        return [id, patch] as const;
      }),
    ).then((entries) => {
      if (alive) useAppStore.getState().updateRooms(Object.fromEntries(entries));
    });
    return () => {
      alive = false;
    };
  }, [bot, roomIds]);
}
