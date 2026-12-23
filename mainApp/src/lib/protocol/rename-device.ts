import { encodeCommand, parseReply } from "@/lib/protocol/device-messages";
import { BotApiError, getUpdates, sendMessage } from "@/lib/telegram/bot-api";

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
 * Resolves with the name the device reports; throws an Error with a short text otherwise.
 */
export async function renameDevice(token: string, roomId: number, id: string, name: string, signal?: AbortSignal) {
  const deadline = Date.now() + RENAME_WAIT_MS;
  const left = () => Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  // one getUpdates per bot at a time: a leftover poll (another tab, a dev remount) ends with 409
  const poll = async (params: { offset?: number; timeout?: number }) => {
    for (;;) {
      try {
        return await getUpdates(token, params, signal);
      } catch (err) {
        if (!(err instanceof BotApiError && err.code === 409) || left() <= 1) throw err;
        await new Promise((r) => setTimeout(r, 1000));
      }
    }
  };
  const askState = () => sendMessage(token, roomId, encodeCommand({ command: "state", id }));

  // skip replies that came before
  const last = await poll({ offset: -1, timeout: 0 });
  let offset = last.length ? last[last.length - 1].update_id + 1 : undefined;
  await sendMessage(token, roomId, encodeCommand({ command: "rename", id, name }));
  await askState();
  let recheckAt = 0;

  const done = (result: string | Error) => {
    // confirm what was read, so the next reader doesn't get it again
    if (offset !== undefined) void getUpdates(token, { offset, timeout: 0 }).catch(() => {});
    if (result instanceof Error) throw result;
    return result;
  };

  while (left() > 0) {
    if (recheckAt && Date.now() >= recheckAt) {
      recheckAt = 0;
      await askState().catch(() => {});
    }
    let updates;
    try {
      const wait = recheckAt ? Math.ceil((recheckAt - Date.now()) / 1000) : left();
      updates = await poll({ offset, timeout: Math.max(1, Math.min(wait, left(), 10)) });
    } catch (err) {
      if (signal?.aborted) throw err;
      await new Promise((r) => setTimeout(r, 1000));
      continue;
    }
    for (const update of updates) {
      offset = update.update_id + 1;
      if (!("channel_post" in update) || !("text" in update.channel_post)) continue;
      if (update.channel_post.chat.id !== roomId) continue;
      const reply = parseReply(update.channel_post.text);
      if (!reply || reply.id !== id) continue;
      if (!reply.ok && reply.command === "rename") return done(new Error(reply.message));
      if (reply.ok && reply.command === "state") {
        if (!reply.info) return done(new Error("Update the device's firmware to rename it."));
        if (reply.info.name === name) return done(reply.info.name);
        // read before the name was applied: ask once more
        recheckAt = Date.now() + RECHECK_MS;
      }
    }
  }
  return done(new Error("The device didn't answer. Is it online?"));
}
