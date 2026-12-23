import { useEffect, useRef, useState } from "react";
import { useIsUnder } from "@/app/under-context";
import { ALL_DEVICES, encodeCommand, parseReply, type Command } from "@/lib/protocol/device-messages";
import { BotApiError, getUpdates, sendMessage } from "@/lib/telegram/bot-api";
import { deviceName, roomName, useAppStore } from "@/store/app-store";
import { clearNotice, showNotice } from "@/store/notice-store";
import { onUserPower, usePanelStore } from "@/store/panel-store";

/** Ask the driven device for its state this often (the user: 10 s). */
export const POLL_MS = 10_000;
/** The manual sync button spins at most this long. */
const SYNC_WAIT_MS = 5_000;
/** Send the color this long after the user stops changing it (the user: 1 s, to tune on real devices). */
export const SEND_DELAY_MS = 500;
/** No poll and remote colors are ignored for this long after the user touched the panel. */
const QUIET_MS = 3000;
/** Last known color per device (from `state` or our own `update`), kept across page switches. */
const knownColors: { current: Record<string, string> } = { current: {} };
/** Devices of the current multi-device selection already switched off (see below). */
let readied = new Set<string>();
/** The one device last asked for `state` on showing Control / switching: coming back to Control
 * with the same device asks nothing (the user: only the first show in a session, and switches). */
let askedFor: string | null = null;
/** A device that hasn't answered `state` within this counts as not answering (nothing is shown,
 * the user: a ⚠ was no use since commands go anyway); it only stops waiting for its color. */
const REPLY_MS = 5_000;
/** A `state` reply carries the device's name: if it changed (renamed elsewhere), take it. */
function syncName(id: string, roomId: number, name: string) {
  const app = useAppStore.getState();
  const device = app.devices.find((d) => d.id === id && d.roomId === roomId);
  if (device && name && device.name !== name) app.renameDevice(id, roomId, name);
}
/** Devices that didn't answer their last `state`: a picker ⏻ sends to them without waiting. */
const noReply = new Set<string>();
/** After the page shows again (phone unlocked), network errors are retried without the
 * "No internet" notice for this long. */
const WAKE_GRACE_MS = 4_000;

type Options = {
  /** Devices the panel drives (selection, else the first device). */
  drivenIds: string[];
  /** Current panel color (#rrggbb), read when sending. */
  color: () => string;
  /** A one-device panel got its device's color from `state`. */
  onRemoteColor: (hex: string) => void;
};

/**
 * Keeps the control panel and the devices in step while Control is open:
 * - reads device replies with one getUpdates long poll, only while the page is visible;
 * - one device driven: asks it for `state` on open, on switching to it and every POLL_MS while
 *   the page is visible and the user isn't touching the panel; its color goes to the panel
 *   (onRemoteColor), its status to the power button;
 * - several devices driven: no `state` (the user): they are all switched off together right away
 *   (an `update` with status false goes to each); then the panel drives them all;
 * - sends `update` (color + status) to the driven devices SEND_DELAY_MS after the user stops
 *   changing the color (`touchColor()`), right away on power; a power switch on a picker tile for a
 *   device the panel isn't driving asks that device for its color first;
 * - problems become notices: no internet, too many requests (waits Telegram's retry_after), a
 *   device not answering, the bot not allowed to post.
 */
/** 429: when Telegram lets us send again. Module-level, so leaving Control and coming back
 * doesn't forget it. */
const blockedUntil = { current: 0 };
/** Commands waiting for the 429 timer, only the latest per kind and device (the user: no pile of
 * color changes): key `update:<id>` / `state:<id>` / `state:all:<room>`. Sent once the timer ends
 * (by the Control screen that is open then). */
const queued = new Map<string, { command: Command; roomId: number }>();
const queueKey = (c: Command, roomId: number) =>
  c.command === "state" && c.id === ALL_DEVICES ? `state:all:${roomId}` : `${c.command}:${c.id}`;
/** The open Control screen's sender; null while none is open (the queue then waits for one). */
let activeSend: ((command: Command, roomId: number) => Promise<boolean>) | null = null;
let flushTimer: ReturnType<typeof setTimeout> | undefined;
function scheduleFlush() {
  clearTimeout(flushTimer);
  flushTimer = setTimeout(flushQueue, Math.max(0, blockedUntil.current - Date.now()));
}
function flushQueue() {
  if (!activeSend) return;
  if (blockedUntil.current > Date.now()) return scheduleFlush();
  const items = [...queued.values()];
  queued.clear();
  for (const { command, roomId } of items) void activeSend(command, roomId);
}
function enqueue(command: Command, roomId: number, isRetry = false) {
  const key = queueKey(command, roomId);
  // a failed send goes back only if nothing newer is already waiting
  if (isRetry && queued.has(key)) return;
  queued.set(key, { command, roomId });
  scheduleFlush();
}

export function useDeviceSync({ drivenIds, color, onRemoteColor }: Options) {
  // shown under the screen being swiped away (SwipeBack): a picture only, no polling or sending
  const under = useIsUnder();
  const savedToken = useAppStore((s) => s.bot?.token);
  const token = under ? undefined : savedToken;
  const key = drivenIds.join();
  const single = drivenIds.length === 1;

  // latest values for the async loops
  const live = useRef({ drivenIds, color, onRemoteColor });
  live.current = { drivenIds, color, onRemoteColor };
  const touchedAt = useRef(0);
  const sendTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const colors = knownColors;
  /** Devices switched on/off from a picker tile whose color we don't know yet: wanted status. */
  const waitingColor = useRef<Record<string, boolean>>({});
  /** `state` sent, not answered yet: device → time sent and whether the picker asked (all
   * devices). */
  const asked = useRef<Record<string, { at: number; all: boolean }>>({});
  const autoSync = useAppStore((s) => s.autoSync);
  /** The manual sync button is waiting for the driven devices' answers. */
  const [syncing, setSyncing] = useState(false);
  const syncWait = useRef<{ ids: Set<string>; timer: ReturnType<typeof setTimeout> } | null>(null);
  const syncAnswered = (id: string) => {
    const wait = syncWait.current;
    if (!wait || !wait.ids.delete(id) || wait.ids.size > 0) return;
    clearTimeout(wait.timer);
    syncWait.current = null;
    setSyncing(false);
  };
  const syncApi = useRef<{
    askState: (id: string) => void;
    askAll: () => void;
    sendUpdate: (id: string, hex: string) => void;
  } | null>(null);

  useEffect(() => {
    if (!token) return;
    const ctrl = new AbortController();
    const devicesNow = () => useAppStore.getState().devices;
    const nameOf = (id: string) => {
      const d = devicesNow().find((x) => x.id === id);
      return d ? deviceName(d) : id;
    };
    const roomOf = (id: string) => devicesNow().find((x) => x.id === id)?.roomId;

    /** Shows/clears the notices for an API result; returns true if it was a network/limit problem. */
    const report = (err: unknown, roomId?: number) => {
      if (!(err instanceof BotApiError)) return false;
      if (err.code === 0) {
        showNotice("offline", { kind: "offline", text: "No internet connection" });
        return true;
      }
      if (err.code === 429) {
        blockedUntil.current = Date.now() + (err.retryAfter ?? 5) * 1000;
        showNotice("rate", { kind: "wait", text: "Too many requests", until: blockedUntil.current });
        setTimeout(() => clearNotice("rate"), (err.retryAfter ?? 5) * 1000);
        return true;
      }
      if (roomId !== undefined && (err.code === 400 || err.code === 403)) {
        const room = useAppStore.getState().rooms.find((r) => r.id === roomId);
        showNotice(`post:${roomId}`, { kind: "warn", text: `Bot can't post in ${room ? roomName(room) : "this room"}` });
      }
      return false;
    };

    // While Telegram makes us wait (429), commands go to `queued` (module level: a newer one
    // replaces the older one for the same device and kind) and leave together when the timer ends.
    const send = async (command: Command, roomId: number): Promise<boolean> => {
      if (ctrl.signal.aborted) {
        // this screen closed meanwhile: the next one sends it
        enqueue(command, roomId);
        return false;
      }
      if (blockedUntil.current > Date.now()) {
        enqueue(command, roomId);
        return false;
      }
      try {
        await sendMessage(token, roomId, encodeCommand(command));
        clearNotice("offline");
        clearNotice(`post:${roomId}`);
        return true;
      } catch (err) {
        report(err, roomId);
        // the one that hit the limit isn't lost: it waits with the others
        if (err instanceof BotApiError && err.code === 429) enqueue(command, roomId, true);
        return false;
      }
    };

    const askState = (id: string) => {
      const roomId = roomOf(id);
      if (roomId === undefined) return;
      // an earlier `state` still waiting keeps its time: asking again (poll, sync, switch) would
      // otherwise restart the wait and a silent device would never time out
      if (!asked.current[id]) asked.current[id] = { at: Date.now(), all: false };
      void send({ command: "state", id }, roomId);
    };

    /** The picker opened: every device's on/off, one `state` to all per room. */
    const askAll = () => {
      const byRoom = new Map<number, string[]>();
      for (const d of devicesNow()) byRoom.set(d.roomId, [...(byRoom.get(d.roomId) ?? []), d.id]);
      for (const [roomId, ids] of byRoom) {
        for (const id of ids) if (!asked.current[id]) asked.current[id] = { at: Date.now(), all: true };
        void send({ command: "state", id: ALL_DEVICES }, roomId);
      }
    };

    const sendUpdate = (id: string, hex: string) => {
      const roomId = roomOf(id);
      if (roomId === undefined) return;
      const status = !usePanelStore.getState().off.includes(id);
      colors.current[id] = hex;
      void send({ command: "update", id, color: hex, status }, roomId);
    };

    // --- replies ---------------------------------------------------------------------------
    // Read only while the page is visible (the user): a copy in the background (another tab, the
    // Mini App minimized, the phone in a pocket) would take the replies away from the copy in use,
    // since one bot has one update queue. Back to visible: skip what came meanwhile, ask the driven
    // device again.
    let pollCtrl: AbortController | null = null;
    const startPolling = (resumed: boolean) => {
      if (pollCtrl || ctrl.signal.aborted) return;
      // aborted on hide or when the screen closes (AbortSignal.any is missing before iOS 17.4)
      const own = new AbortController();
      pollCtrl = own;
      ctrl.signal.addEventListener("abort", () => own.abort(), { once: true });
      const signal = own.signal;
      void readReplies(signal, () => {
        const driven = live.current.drivenIds;
        if (resumed && driven.length === 1) askState(driven[0]);
      });
    };
    const stopPolling = () => {
      pollCtrl?.abort();
      pollCtrl = null;
      // nobody reads the answers now: hidden time doesn't count as not answering
      asked.current = {};
    };
    const onVisibility = () => (document.visibilityState === "visible" ? startPolling(true) : stopPolling());
    document.addEventListener("visibilitychange", onVisibility);

    const readReplies = async (signal: AbortSignal, onReady: () => void) => {
      // right after the phone is unlocked the network may need a moment: retry quietly at first
      const quietUntil = Date.now() + WAKE_GRACE_MS;
      let offset: number | undefined;
      let first = true;
      while (!signal.aborted) {
        const wait = blockedUntil.current - Date.now();
        if (wait > 0) await new Promise((r) => setTimeout(r, wait));
        try {
          // first call: skip what is already there (old replies)
          const updates = await getUpdates(token, first ? { offset: -1, timeout: 0 } : { offset, timeout: 20 }, signal);
          clearNotice("offline");
          if (first) {
            first = false;
            offset = updates.length ? updates[updates.length - 1].update_id + 1 : undefined;
            onReady();
            continue;
          }
          for (const update of updates) {
            offset = update.update_id + 1;
            if (!("channel_post" in update) || !("text" in update.channel_post)) continue;
            const reply = parseReply(update.channel_post.text);
            if (!reply) continue;
            if (!reply.ok) {
              showNotice(`dev:${reply.id}`, { kind: "warn", text: `${nameOf(reply.id)}: ${reply.message}` });
              setTimeout(() => clearNotice(`dev:${reply.id}`), 5000);
              continue;
            }
            if (reply.command !== "state") continue;
            const { id } = reply;
            const { color: hex, status } = reply.state;
            delete asked.current[id];
            syncAnswered(id);
            clearNotice(`dev:${id}`);
            noReply.delete(id);
            // the name follows the device (renamed in another copy of the app)
            if (reply.info) syncName(id, update.channel_post.chat.id, reply.info.name);
            colors.current[id] = hex;
            // a picker tile switched this device: now that its color is known, send it
            if (id in waitingColor.current) {
              const want = waitingColor.current[id];
              delete waitingColor.current[id];
              usePanelStore.getState().setDevicesOn([id], want, true);
              sendUpdate(id, hex);
              continue;
            }
            const quiet = Date.now() - touchedAt.current > QUIET_MS && !sendTimer.current;
            if (!quiet) continue; // the user is changing it right now: ours wins
            usePanelStore.getState().setDevicesOn([id], status, true);
            const { drivenIds: driven } = live.current;
            if (driven.length === 1 && driven[0] === id) live.current.onRemoteColor(hex);
          }
        } catch (err) {
          if (signal.aborted) return;
          if (err instanceof BotApiError && err.code === 409) {
            // another getUpdates (another tab, a dev reload): it ends within seconds
            await new Promise((r) => setTimeout(r, 1000));
            continue;
          }
          if (err instanceof BotApiError && err.code === 0 && Date.now() < quietUntil) {
            await new Promise((r) => setTimeout(r, 1000));
            continue;
          }
          report(err);
          await new Promise((r) => setTimeout(r, 3000));
        }
      }
    };
    if (document.visibilityState === "visible") startPolling(false);

    // --- power from anywhere (panel button, tab bar, picker tiles) --------------------------
    const offPower = onUserPower((ids) => {
      touchedAt.current = Date.now();
      const driven = live.current.drivenIds;
      const off = usePanelStore.getState().off;
      for (const id of ids) {
        if (driven.includes(id)) {
          // touching the wheel of an off light switches it on and changes the color in one go:
          // the color send (pending by then) carries the status, so don't send twice
          setTimeout(() => {
            if (!sendTimer.current) sendUpdate(id, live.current.color());
          }, 0);
        }
        else if (colors.current[id]) sendUpdate(id, colors.current[id]);
        // not answering anyway: don't wait for its color, send with the panel's (the user: no
        // answer is no reason not to try)
        else if (noReply.has(id)) sendUpdate(id, live.current.color());
        else {
          // keep its color: learn it first, the reply sends the update
          waitingColor.current[id] = !off.includes(id);
          askState(id);
        }
      }
    });

    // --- no reply ----------------------------------------------------------------------------
    const watchdog = setInterval(() => {
      const now = Date.now();
      for (const [id, { at }] of Object.entries(asked.current)) {
        if (now - at < REPLY_MS) continue;
        delete asked.current[id];
        noReply.add(id);
        // a picker ⏻ was waiting for its color: send anyway, with the panel's color
        if (id in waitingColor.current) {
          delete waitingColor.current[id];
          sendUpdate(id, live.current.color());
        }
      }
    }, 1000);

    syncApi.current = { askState, askAll, sendUpdate };
    activeSend = send;
    // commands left waiting by a Control screen that has closed meanwhile
    if (queued.size > 0) scheduleFlush();
    return () => {
      ctrl.abort();
      stopPolling();
      document.removeEventListener("visibilitychange", onVisibility);
      if (activeSend === send) activeSend = null;
      offPower();
      clearInterval(watchdog);
      syncApi.current = null;
      clearNotice("offline");
      clearNotice("rate");
    };
  }, [token]);

  // --- the driven devices changed ------------------------------------------------------------
  useEffect(() => {
    const api = syncApi.current;
    if (!api || drivenIds.length === 0) return;
    if (single) {
      // the first show of Control in this session and every switch to another device ask it
      // (the user); coming back to Control with the same device doesn't
      readied = new Set();
      if (askedFor === drivenIds[0]) return;
      askedFor = drivenIds[0];
      api.askState(drivenIds[0]);
      return;
    }
    // several: all off together, then they move as one (the user). Only devices new to the
    // selection: Multiple applies every tap at once, and coming back to Control with the same
    // devices must not switch them off again.
    askedFor = null;
    const fresh = drivenIds.filter((id) => !readied.has(id));
    readied = new Set(drivenIds);
    if (fresh.length === 0) return;
    usePanelStore.getState().setDevicesOn(fresh, false, true);
    // sent to the devices, not just shown: each gets `update` with status false
    for (const id of fresh) api.sendUpdate(id, colors.current[id] ?? color());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, token]);

  // --- poll the one driven device ---------------------------------------------------------------
  useEffect(() => {
    if (!single || !autoSync) return;
    const t = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - touchedAt.current < QUIET_MS || sendTimer.current) return;
      syncApi.current?.askState(live.current.drivenIds[0]);
    }, POLL_MS);
    return () => clearInterval(t);
  }, [single, key, autoSync]);

  // pending color send on leaving
  useEffect(
    () => () => {
      if (sendTimer.current) clearTimeout(sendTimer.current);
    },
    [],
  );

  /** The user changed the color: send it to the driven devices once they pause. */
  const touchColor = () => {
    touchedAt.current = Date.now();
    if (sendTimer.current) clearTimeout(sendTimer.current);
    sendTimer.current = setTimeout(() => {
      sendTimer.current = null;
      touchedAt.current = Date.now();
      const hex = live.current.color();
      for (const id of live.current.drivenIds) syncApi.current?.sendUpdate(id, hex);
    }, SEND_DELAY_MS);
  };

  /** The device picker opened: ask every device for its on/off. */
  const askAll = () => syncApi.current?.askAll();

  /** Manual sync (Auto sync off): ask every driven device for its state now. `syncing` stays on
   * until they all answer, at most SYNC_WAIT_MS (a silent device just doesn't answer). */
  const syncNow = () => {
    const api = syncApi.current;
    if (!api || syncWait.current) return;
    const ids = live.current.drivenIds;
    if (ids.length === 0) return;
    touchedAt.current = 0; // a manual sync always applies the answer
    syncWait.current = {
      ids: new Set(ids),
      timer: setTimeout(() => {
        syncWait.current = null;
        setSyncing(false);
      }, SYNC_WAIT_MS),
    };
    setSyncing(true);
    for (const id of ids) api.askState(id);
  };

  return { touchColor, askAll, syncNow, syncing };
}
