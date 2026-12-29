// The data the app keeps: the bot, rooms (Telegram channels) and devices.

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
