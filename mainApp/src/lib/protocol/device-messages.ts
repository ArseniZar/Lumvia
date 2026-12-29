// mainApp ⇄ firmware messages in the room's Telegram channel. Every message text is JSON.
// Source of truth: ../docs/protocols/mainapp-firmware/asyncapi.yaml

/** `id` for a command to every device in the channel. */
export const ALL_DEVICES = "FF:FF:FF:FF:FF:FF";

export type ScanCommand = { command: "scan"; id: string };
export type StateCommand = { command: "state"; id: string };
export type UpdateCommand = { command: "update"; id: string; color: string; status: boolean };
/** Unicast only (never ALL_DEVICES). No reply on success: the new name comes with `state`. */
export type RenameCommand = { command: "rename"; id: string; name: string };
export type Command = ScanCommand | StateCommand | UpdateCommand | RenameCommand;

export type ScanReply = {
  ok: true;
  code: 200;
  command: "scan";
  id: string;
  info: { name: string; mdnsName: string };
};
export type StateReply = {
  ok: true;
  code: 200;
  command: "state";
  id: string;
  state: { color: string; status: boolean };
  /** The device's name, for sync (firmware since 2026-12-22; older firmware leaves it out). */
  info?: { name: string; mdnsName: string };
};
/** 400 can't parse, 404 unknown command, 422 invalid value (e.g. a bad name). */
export type ErrorReply = { ok: false; code: 400 | 404 | 422; command: string; id: string; message: string };
export type Reply = ScanReply | StateReply | ErrorReply;

/** A device name the firmware accepts: 1–32 UTF-8 bytes after trimming, no control characters.
 * Returns the trimmed name or an error text. */
export function checkDeviceName(raw: string): { name: string } | { error: string } {
  const name = raw.trim();
  if (!name) return { error: "Enter a name." };
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(name)) return { error: "No special characters." };
  if (new TextEncoder().encode(name).length > 32) return { error: "Name is too long." };
  return { name };
}

export const encodeCommand = (command: Command) => JSON.stringify(command);

/** Parses a channel post. Returns null for anything that is not a device reply (including our own commands). */
export function parseReply(text: string | undefined): Reply | null {
  if (!text) return null;
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObject(data) || typeof data.ok !== "boolean" || typeof data.command !== "string" || typeof data.id !== "string") {
    return null;
  }
  if (!data.ok) return typeof data.message === "string" ? (data as ErrorReply) : null;
  if (data.command === "scan" && isObject(data.info) && typeof data.info.name === "string") return data as ScanReply;
  if (data.command === "state" && isObject(data.state) && typeof data.state.color === "string") {
    // a malformed info is dropped, the state still counts
    if (!(isObject(data.info) && typeof data.info.name === "string")) delete data.info;
    return data as StateReply;
  }
  return null;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
