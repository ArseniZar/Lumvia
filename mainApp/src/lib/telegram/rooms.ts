// Room (= Telegram channel) checks shared by the screens: add a room, change the token, Settings.
import { getChat, getChatMember } from "./bot-api";
import { UserError } from "./errors";
import type { Room } from "@/store/app-store";

/** Can this bot post in the room? (admin + "Post messages"; any error counts as no). */
export async function canPost(token: string, botId: number, roomId: number) {
  try {
    const m = await getChatMember(token, roomId, botId);
    return m.status === "administrator" && !!m.can_post_messages;
  } catch {
    return false;
  }
}

/** Rooms where this bot is not an admin that can post (or can't be checked). */
export async function roomsWithoutPosting(token: string, botId: number, rooms: Room[]) {
  const ok = await Promise.all(rooms.map((room) => canPost(token, botId, room.id)));
  return rooms.filter((_, i) => !ok[i]);
}

/** getChat 400 "chat not found", 403 "bot is not a member of the channel chat". */
export const CHANNEL_ERRORS = {
  400: "Channel not found, or your bot isn't in it.",
  403: "Channel not found, or your bot isn't in it.",
};

/** A channel the bot can post in, ready to be added as a room; throws a UserError otherwise. */
export async function checkChannel(token: string, botId: number, chatId: string | number) {
  const chat = await getChat(token, chatId);
  if (chat.type !== "channel") throw new UserError("This is a group or a chat, not a channel.");
  const member = await getChatMember(token, chat.id, botId);
  if (member.status !== "administrator" || !member.can_post_messages)
    throw new UserError("Make your bot an admin with the “Post messages” right.");
  return { id: chat.id, title: chat.title, username: chat.username, inviteLink: chat.invite_link };
}
