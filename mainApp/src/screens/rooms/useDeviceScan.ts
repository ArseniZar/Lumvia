import { useEffect, useState } from "react";
import { ALL_DEVICES, encodeCommand, parseReply } from "@/lib/protocol/device-messages";
import { BotApiError, getUpdates, sendMessage } from "@/lib/telegram/bot-api";

export const SCAN_SECONDS = 20;

export type FoundDevice = { id: string; name: string };
export type ScanStatus = "scanning" | "done" | "error";

/**
 * Sends `scan` to every device in the room, then long-polls getUpdates for up to
 * SCAN_SECONDS. Each reply shows up as soon as it arrives; the user doesn't have to wait.
 * No `state` here (one message less of Telegram's ~20/min): new devices count as on until the
 * first sync. Leaving the screen aborts the request in flight.
 */
export function useDeviceScan(token: string, roomId: number) {
  const [run, setRun] = useState(0);
  const [found, setFound] = useState<FoundDevice[]>([]);
  const [status, setStatus] = useState<ScanStatus>("scanning");
  const [error, setError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(SCAN_SECONDS);

  useEffect(() => {
    const ctrl = new AbortController();
    const deadline = Date.now() + SCAN_SECONDS * 1000;
    const left = () => Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    setFound([]);
    setStatus("scanning");
    setError(null);
    setSecondsLeft(SCAN_SECONDS);
    const tick = setInterval(() => setSecondsLeft(left()), 250);

    (async () => {
      // Telegram allows one getUpdates per bot at a time; a second one ends the first with 409.
      // A leftover long poll (another tab, dev remount, hot reload) clears within seconds, so retry.
      const poll = async (params: { offset?: number; timeout?: number }) => {
        for (;;) {
          try {
            return await getUpdates(token, params, ctrl.signal);
          } catch (err) {
            if (!(err instanceof BotApiError && err.code === 409) || left() <= 1) throw err;
            await new Promise((r) => setTimeout(r, 1000));
            if (ctrl.signal.aborted) throw err;
          }
        }
      };

      try {
        // Skip replies to earlier scans: offset -1 returns only the newest update,
        // and the next call with its id + 1 confirms everything up to it.
        const last = await poll({ offset: -1, timeout: 0 });
        let offset = last.length ? last[last.length - 1].update_id + 1 : undefined;

        await sendMessage(token, roomId, encodeCommand({ command: "scan", id: ALL_DEVICES }));

        // The scan has gone out: from here nothing counts as a failure (the user: "failed" is only
        // a message that couldn't be sent). A broken read (network, another copy reading the
        // channel) is retried until the time is up; then the scan just ends with what came.
        while (left() > 0) {
          let updates;
          try {
            updates = await poll({ offset, timeout: Math.min(left(), 10) });
          } catch (err) {
            if (ctrl.signal.aborted) throw err;
            await new Promise((r) => setTimeout(r, 1000));
            continue;
          }
          for (const update of updates) {
            offset = update.update_id + 1;
            if (!("channel_post" in update)) continue;
            const post = update.channel_post;
            if (post.chat.id !== roomId || !("text" in post)) continue;
            const reply = parseReply(post.text);
            if (reply?.ok && reply.command === "scan") {
              const device = { id: reply.id, name: reply.info.name };
              setFound((list) => (list.some((d) => d.id === device.id) ? list : [...list, device]));
            }
          }
        }
        // Confirm the last batch so it isn't read again by the next scan.
        if (offset !== undefined) await getUpdates(token, { offset, timeout: 0 }, ctrl.signal).catch(() => {});
        setStatus("done");
      } catch (err) {
        if (ctrl.signal.aborted) return;
        setError(err instanceof BotApiError ? err.message : "Something went wrong. Try again.");
        setStatus("error");
      } finally {
        clearInterval(tick);
        if (!ctrl.signal.aborted) setSecondsLeft(0);
      }
    })();

    return () => {
      ctrl.abort();
      clearInterval(tick);
    };
  }, [token, roomId, run]);

  return { found, status, error, secondsLeft, rescan: () => setRun((r) => r + 1) };
}
