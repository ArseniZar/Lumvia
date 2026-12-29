// The shared reader of device replies in a room's channel (scan, rename, sync use it).
import { parseReply, type Reply } from "@/lib/protocol/device-messages";
import { getUpdates } from "./bot-api";
import { isApiError } from "./errors";

type Options = {
  token: string;
  signal: AbortSignal;
  /** Stop reading at this time (ms); without it, read until `signal` aborts. */
  until?: number;
  /** Only replies posted in this channel. */
  roomId?: number;
  /** Called once old updates are skipped: the place to send the command whose replies we want. */
  onReady?: () => void | Promise<void>;
  /** Each device reply; return true to stop reading. */
  onReply: (reply: Reply, roomId: number) => boolean | void;
  /** Called when a read fails (not for 409: another reader, retried in 1 s); returns how many ms
   * to wait before the next try (default 3 s). Without it, an error before onReady is thrown;
   * with it, that first read is retried like the others (a reader that runs until aborted). */
  onError?: (err: unknown) => number | void;
  /** Called after each successful read (e.g. to clear a "No internet" notice). */
  onOk?: () => void;
  /** Milliseconds to wait before the next read (e.g. while Telegram asks to wait after a 429). */
  pause?: () => number;
};

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * One getUpdates long poll for device replies, the same everywhere:
 * - first skips what is already there (offset -1), so old replies are never read again;
 * - 409 (another getUpdates for this bot: another tab, a dev reload) → retry in 1 s;
 * - other read errors → `onError`, retry in 3 s (network, Telegram down) until `until`;
 *   with `onError`, the very first read (skipping old updates) is retried the same way;
 * - on the way out confirms what was read, so the next reader doesn't get it again.
 */
export async function readReplies({ token, signal, until, roomId, onReady, onReply, onError, onOk, pause }: Options) {
  const left = () => (until === undefined ? Infinity : until - Date.now());
  const poll = async (params: { offset?: number; timeout?: number }) => {
    for (;;) {
      try {
        return await getUpdates(token, params, signal);
      } catch (err) {
        if (!isApiError(err, 409) || signal.aborted || left() <= 1000) throw err;
        await wait(1000);
      }
    }
  };

  const retryIn = (err: unknown) => {
    const ms = onError?.(err);
    return typeof ms === "number" ? ms : isApiError(err, 409) ? 1000 : 3000;
  };

  let last;
  for (;;) {
    try {
      last = await poll({ offset: -1, timeout: 0 });
      onOk?.();
      break;
    } catch (err) {
      if (!onError || signal.aborted || left() <= 0) throw err;
      await wait(retryIn(err));
    }
  }
  let offset = last.length ? last[last.length - 1].update_id + 1 : undefined;
  await onReady?.();

  let stop = false;
  while (!stop && !signal.aborted && left() > 0) {
    const hold = pause?.() ?? 0;
    if (hold > 0) await wait(hold);
    let updates;
    try {
      updates = await poll({ offset, timeout: Math.max(1, Math.min(Math.ceil(left() / 1000), 20)) });
      onOk?.();
    } catch (err) {
      if (signal.aborted) break;
      await wait(retryIn(err));
      continue;
    }
    for (const update of updates) {
      offset = update.update_id + 1;
      if (!("channel_post" in update) || !("text" in update.channel_post)) continue;
      const chat = update.channel_post.chat.id;
      if (roomId !== undefined && chat !== roomId) continue;
      const reply = parseReply(update.channel_post.text);
      if (reply && onReply(reply, chat)) stop = true;
    }
  }
  if (offset !== undefined && !signal.aborted) void getUpdates(token, { offset, timeout: 0 }).catch(() => {});
}
