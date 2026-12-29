import { useEffect, useState } from "react";
import { ALL_DEVICES, encodeCommand } from "@/lib/protocol/device-messages";
import { sendMessage } from "@/lib/telegram/bot-api";
import { errorText } from "@/lib/telegram/errors";
import { readReplies } from "@/lib/telegram/replies";

export const SCAN_SECONDS = 20;

export type FoundDevice = { id: string; name: string };
export type ScanStatus = "scanning" | "done" | "error";

/**
 * Sends `scan` to every device in the room, then reads replies for SCAN_SECONDS. Each reply
 * shows up as soon as it arrives; the user doesn't have to wait. No `state` here (one message
 * less of Telegram's ~20/min): new devices count as on until the first sync.
 * "Scan failed" only when `scan` couldn't be sent (the user): later read errors are retried by
 * the reader until the time is up. Leaving the screen aborts the request in flight.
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

    readReplies({
      token,
      signal: ctrl.signal,
      until: deadline,
      roomId,
      onReady: () => sendMessage(token, roomId, encodeCommand({ command: "scan", id: ALL_DEVICES })).then(() => {}),
      onReply: (reply) => {
        if (!reply.ok || reply.command !== "scan") return;
        const device = { id: reply.id, name: reply.info.name };
        setFound((list) => (list.some((d) => d.id === device.id) ? list : [...list, device]));
      },
    })
      .then(() => !ctrl.signal.aborted && setStatus("done"))
      .catch((err) => {
        if (ctrl.signal.aborted) return;
        setError(errorText(err));
        setStatus("error");
      })
      .finally(() => {
        clearInterval(tick);
        if (!ctrl.signal.aborted) setSecondsLeft(0);
      });

    return () => {
      ctrl.abort();
      clearInterval(tick);
    };
  }, [token, roomId, run]);

  return { found, status, error, secondsLeft, rescan: () => setRun((r) => r + 1) };
}
