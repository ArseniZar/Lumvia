// mainApp ⇄ firmware messages in the room's Telegram channel. Every message text is JSON.
// Source of truth: ../docs/protocols/mainapp-firmware/asyncapi.yaml

/** `id` for a command to every device in the channel. */
export const ALL_DEVICES = "FF:FF:FF:FF:FF:FF";

export type ScanCommand = { command: "scan"; id: string };
export type StateCommand = { command: "state"; id: string };
export type UpdateCommand = { command: "update"; id: string; color: string; status: boolean };
export type Command = ScanCommand | StateCommand | UpdateCommand;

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
};
export type ErrorReply = { ok: false; code: 400 | 404; command: string; id: string; message: string };
export type Reply = ScanReply | StateReply | ErrorReply;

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
  if (data.command === "state" && isObject(data.state) && typeof data.state.color === "string") return data as StateReply;
  return null;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
