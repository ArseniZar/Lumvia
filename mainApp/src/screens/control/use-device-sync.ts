import { useEffect, useRef } from "react";
import { useIsUnder } from "@/app/under-context";
import { ALL_DEVICES, encodeCommand, parseReply, type Command } from "@/lib/protocol/device-messages";
import { BotApiError, getUpdates, sendMessage } from "@/lib/telegram/bot-api";
import { deviceName, roomName, useAppStore } from "@/store/app-store";
import { clearNotice, showNotice } from "@/store/notice-store";
import { onUserPower, usePanelStore } from "@/store/panel-store";

/** Ask the driven device for its state this often (the user: 10 s). */
export const POLL_MS = 10_000;
/** Send the color this long after the user stops changing it (the user: 1 s, to tune on real devices). */
export const SEND_DELAY_MS = 1000;
/** No poll and remote colors are ignored for this long after the user touched the panel. */
const QUIET_MS = 3000;
/** Last known color per device (from `state` or our own `update`), kept across page switches. */
const knownColors: { current: Record<string, string> } = { current: {} };
/** Devices of the current multi-device selection already switched off (see below). */
let readied = new Set<string>();
/** A device that hasn't answered `state` within this counts as a miss; two in a row → notice. */
const REPLY_MS = 8000;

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
 * - reads device replies with one getUpdates long poll;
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
  const blockedUntil = useRef(0);
  const colors = knownColors;
  /** Devices switched on/off from a picker tile whose color we don't know yet: wanted status. */
  const waitingColor = useRef<Record<string, boolean>>({});
  /** `state` sent, not answered yet: device → time sent and whether the picker asked (all
   * devices: a miss only marks its tile); misses in a row. */
  const asked = useRef<Record<string, { at: number; all: boolean }>>({});
  const misses = useRef<Record<string, number>>({});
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

    const send = async (command: Command, roomId: number) => {
      const wait = blockedUntil.current - Date.now();
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      if (ctrl.signal.aborted) return false;
      try {
        await sendMessage(token, roomId, encodeCommand(command));
        clearNotice("offline");
        clearNotice(`post:${roomId}`);
        return true;
      } catch (err) {
        report(err, roomId);
        return false;
      }
    };

    const askState = (id: string) => {
      const roomId = roomOf(id);
      if (roomId === undefined) return;
      asked.current[id] = { at: Date.now(), all: false };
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
    (async () => {
      let offset: number | undefined;
      let first = true;
      while (!ctrl.signal.aborted) {
        const wait = blockedUntil.current - Date.now();
        if (wait > 0) await new Promise((r) => setTimeout(r, wait));
        try {
          // first call: skip what is already there (old replies)
          const updates = await getUpdates(token, first ? { offset: -1, timeout: 0 } : { offset, timeout: 20 }, ctrl.signal);
          clearNotice("offline");
          if (first) {
            first = false;
            offset = updates.length ? updates[updates.length - 1].update_id + 1 : undefined;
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
            misses.current[id] = 0;
            clearNotice(`dev:${id}`);
            usePanelStore.getState().setSilent(id, false);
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
          if (ctrl.signal.aborted) return;
          if (err instanceof BotApiError && err.code === 409) {
            // another getUpdates (another tab, a dev reload): it ends within seconds
            await new Promise((r) => setTimeout(r, 1000));
            continue;
          }
          report(err);
          await new Promise((r) => setTimeout(r, 3000));
        }
      }
    })();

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
      for (const [id, { at, all }] of Object.entries(asked.current)) {
        if (now - at < REPLY_MS) continue;
        delete asked.current[id];
        // its tile in the picker gets a warning
        usePanelStore.getState().setSilent(id, true);
        if (all) continue;
        const wasWaiting = id in waitingColor.current;
        delete waitingColor.current[id];
        misses.current[id] = (misses.current[id] ?? 0) + 1;
        if (misses.current[id] >= 2 || wasWaiting)
          showNotice(`dev:${id}`, { kind: "warn", text: `${nameOf(id)} isn't responding` });
      }
    }, 1000);

    syncApi.current = { askState, askAll, sendUpdate };
    return () => {
      ctrl.abort();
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
      // every switch to a device asks it: something may have changed meanwhile (the user)
      readied = new Set();
      api.askState(drivenIds[0]);
      return;
    }
    // several: all off together, then they move as one (the user). Only devices new to the
    // selection: Multiple applies every tap at once, and coming back to Control with the same
    // devices must not switch them off again.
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
    if (!single) return;
    const t = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - touchedAt.current < QUIET_MS || sendTimer.current) return;
      syncApi.current?.askState(live.current.drivenIds[0]);
    }, POLL_MS);
    return () => clearInterval(t);
  }, [single, key]);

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

  return { touchColor, askAll };
}
