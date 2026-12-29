// Sending commands to devices, the same for every sender on Control: the 429 wait, the queue of
// commands waiting for it, and the notices for send problems. No React; module level, so leaving
// Control and coming back doesn't forget a wait or the commands behind it.
import { ALL_DEVICES, encodeCommand, type Command } from "@/lib/protocol/device-messages";
import { sendMessage } from "@/lib/telegram/bot-api";
import { isApiError } from "@/lib/telegram/errors";
import { roomName, useAppStore } from "@/store/app-store";
import { clearNotice, showNotice } from "@/store/notice-store";

/** 429: when Telegram lets us send again. */
let blockedUntil = 0;
/** Milliseconds until Telegram lets us send again (0: now). */
export const waitLeft = () => Math.max(0, blockedUntil - Date.now());

/** Commands waiting for the 429 timer, only the latest per kind and device (the user: no pile of
 * color changes): key `update:<id>` / `state:<id>` / `state:all:<room>`. */
const queued = new Map<string, { command: Command; roomId: number }>();
const queueKey = (c: Command, roomId: number) =>
  c.command === "state" && c.id === ALL_DEVICES ? `state:all:${roomId}` : `${c.command}:${c.id}`;

/** The open Control screen's bot token; null while none is open (the queue then waits for one). */
let token: string | null = null;
let flushTimer: ReturnType<typeof setTimeout> | undefined;

function scheduleFlush() {
  clearTimeout(flushTimer);
  flushTimer = setTimeout(flush, waitLeft());
}
function flush() {
  if (!token) return;
  if (waitLeft() > 0) return scheduleFlush();
  const items = [...queued.values()];
  queued.clear();
  for (const { command, roomId } of items) void send(command, roomId);
}
function enqueue(command: Command, roomId: number, isRetry = false) {
  const key = queueKey(command, roomId);
  // a failed send goes back only if nothing newer is already waiting
  if (isRetry && queued.has(key)) return;
  queued.set(key, { command, roomId });
  scheduleFlush();
}

/**
 * The notices for a failed Bot API call: no internet, too many requests (also starts the wait
 * for retry_after), the bot not allowed to post in `roomId`.
 */
export function reportError(err: unknown, roomId?: number) {
  if (isApiError(err, 0)) showNotice("offline", { kind: "offline", text: "No internet connection" });
  else if (isApiError(err, 429)) {
    const ms = (err.retryAfter ?? 5) * 1000;
    blockedUntil = Date.now() + ms;
    showNotice("rate", { kind: "wait", text: "Too many requests", until: blockedUntil });
    setTimeout(() => clearNotice("rate"), ms);
  } else if (roomId !== undefined && isApiError(err, 400, 403)) {
    const room = useAppStore.getState().rooms.find((r) => r.id === roomId);
    showNotice(`post:${roomId}`, { kind: "warn", text: `Bot can't post in ${room ? roomName(room) : "this room"}` });
  }
}

/** Control opened with this bot: commands go out (and the ones left waiting leave once they
 * may). Returns the close, which keeps what is still queued for the next Control. */
export function openSender(botToken: string) {
  token = botToken;
  if (queued.size > 0) scheduleFlush();
  return () => {
    if (token === botToken) token = null;
    clearNotice("offline");
    clearNotice("rate");
  };
}

/** Sends one command, or queues it while Telegram makes us wait (or no Control is open).
 * Resolves true once it is posted. */
export async function send(command: Command, roomId: number): Promise<boolean> {
  if (!token || waitLeft() > 0) {
    enqueue(command, roomId);
    return false;
  }
  try {
    await sendMessage(token, roomId, encodeCommand(command));
    clearNotice("offline");
    clearNotice(`post:${roomId}`);
    return true;
  } catch (err) {
    reportError(err, roomId);
    // the one that hit the limit isn't lost: it waits with the others
    if (isApiError(err, 429)) enqueue(command, roomId, true);
    return false;
  }
}
