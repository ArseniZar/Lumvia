import { encodeCommand } from "@/lib/protocol/device-messages";
import { sendMessage } from "@/lib/telegram/bot-api";
import { UserError } from "@/lib/telegram/errors";
import { readReplies } from "@/lib/telegram/replies";

/** How long to wait for the device to confirm the new name. */
const RENAME_WAIT_MS = 10_000;
/** `state` still had the old name: ask again after this. */
const RECHECK_MS = 1500;

/**
 * Renames one device and waits until it confirms (the name is the device's own, like a room's
 * name is the channel title: the app changes it only once the device has it).
 * `rename` has no reply on success, so `state` (it carries `info.name`) is asked right after.
 * The firmware applies the name on its next loop, so a `state` read in the same batch may still
 * have the old name: then `state` is asked again. An error reply to `rename` (400/422) ends it.
 * Resolves with the name the device reports; throws a UserError with a short text otherwise.
 */
export async function renameDevice(token: string, roomId: number, id: string, name: string) {
  const ctrl = new AbortController();
  const askState = () => sendMessage(token, roomId, encodeCommand({ command: "state", id }));
  let result: string | UserError = new UserError("The device didn't answer. Is it online?");
  let recheck: ReturnType<typeof setTimeout> | undefined;

  await readReplies({
    token,
    signal: ctrl.signal,
    until: Date.now() + RENAME_WAIT_MS,
    roomId,
    onReady: async () => {
      await sendMessage(token, roomId, encodeCommand({ command: "rename", id, name }));
      await askState();
    },
    onReply: (reply) => {
      if (reply.id !== id) return;
      if (!reply.ok && reply.command === "rename") {
        result = new UserError(reply.message);
        return true;
      }
      if (!reply.ok || reply.command !== "state") return;
      if (!reply.info) {
        result = new UserError("Update the device's firmware to rename it.");
        return true;
      }
      if (reply.info.name === name) {
        result = reply.info.name;
        return true;
      }
      // read before the name was applied: ask once more
      clearTimeout(recheck);
      recheck = setTimeout(() => void askState().catch(() => {}), RECHECK_MS);
    },
  });
  clearTimeout(recheck);
  if (result instanceof UserError) throw result;
  return result;
}
