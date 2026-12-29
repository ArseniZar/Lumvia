import { useEffect, useRef, useState } from "react";
import { useIsUnder } from "@/app/under-context";
import { ALL_DEVICES, type Reply } from "@/lib/protocol/device-messages";
import { deviceName, useAppStore } from "@/store/app-store";
import { clearNotice, showNotice } from "@/store/notice-store";
import { onUserPower, usePanelStore } from "@/store/panel-store";
import { createWaits, knownColors, newInSelection, noReply, shouldAsk, syncName } from "../sync/device-state";
import { readWhileVisible } from "../sync/read-visible";
import { openSender, send } from "../sync/send-queue";

/** Ask the driven device for its state this often (the user: 10 s). */
export const POLL_MS = 10_000;
/** The manual sync button spins at most this long. */
const SYNC_WAIT_MS = 5_000;
/** Send the color this long after the user stops changing it (the user: 1 s, to tune on real devices). */
export const SEND_DELAY_MS = 500;
/** No poll and remote colors are ignored for this long after the user touched the panel. */
const QUIET_MS = 3000;

type Options = {
  /** Devices the panel drives (selection, else the first device). */
  drivenIds: string[];
  /** Current panel color (#rrggbb), read when sending. */
  color: () => string;
  /** A one-device panel got its device's color from `state`. */
  onRemoteColor: (hex: string) => void;
};

/** What the open Control can do with the devices (set while it runs with a token). */
type SyncApi = {
  askState: (id: string) => void;
  askAll: () => void;
  sendUpdate: (id: string, hex: string) => void;
};

const devicesNow = () => useAppStore.getState().devices;
const roomOf = (id: string) => devicesNow().find((d) => d.id === id)?.roomId;
const nameOf = (id: string) => {
  const d = devicesNow().find((x) => x.id === id);
  return d ? deviceName(d) : id;
};

/**
 * Keeps the control panel and the devices in step while Control is open. The parts:
 * `sync/send-queue` (sending, the 429 wait, notices), `sync/read-visible` (replies, only while the
 * page is visible), `sync/device-state` (known colors, waits, who doesn't answer). Here:
 * - one device driven: `state` on open, on switching to it and every POLL_MS while the user isn't
 *   touching the panel; its color goes to the panel (onRemoteColor), its status to power;
 * - several devices driven: no `state` (the user): all switched off together right away (an
 *   `update` with status false to each); then the panel drives them all;
 * - `update` (color + status) to the driven devices SEND_DELAY_MS after the user stops changing
 *   the color (`touchColor()`), right away on power; power on a picker tile for a device whose
 *   color isn't known asks that device first.
 */
export function useDeviceSync({ drivenIds, color, onRemoteColor }: Options) {
  // shown under the screen being swiped away (SwipeBack): a picture only, no polling or sending
  const under = useIsUnder();
  const savedToken = useAppStore((s) => s.bot?.token);
  const token = under ? undefined : savedToken;
  const autoSync = useAppStore((s) => s.autoSync);
  const key = drivenIds.join();
  const single = drivenIds.length === 1;

  // latest values for the callbacks
  const live = useRef({ drivenIds, color, onRemoteColor });
  live.current = { drivenIds, color, onRemoteColor };
  const touchedAt = useRef(0);
  const sendTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** The user is changing the panel right now: no poll, and a remote color doesn't win. */
  const busy = () => Date.now() - touchedAt.current < QUIET_MS || !!sendTimer.current;
  const api = useRef<SyncApi | null>(null);
  const manual = useManualSync();

  useEffect(() => {
    if (!token) return;
    const closeSender = openSender(token);
    const waits = createWaits();

    const askState = (id: string) => {
      const roomId = roomOf(id);
      if (roomId === undefined) return;
      waits.asked(id);
      void send({ command: "state", id }, roomId);
    };
    /** The picker opened: every device's on/off, one `state` to all per room. */
    const askAll = () => {
      const byRoom = new Map<number, string[]>();
      for (const d of devicesNow()) byRoom.set(d.roomId, [...(byRoom.get(d.roomId) ?? []), d.id]);
      for (const [roomId, ids] of byRoom) {
        ids.forEach(waits.asked);
        void send({ command: "state", id: ALL_DEVICES }, roomId);
      }
    };
    const sendUpdate = (id: string, hex: string) => {
      const roomId = roomOf(id);
      if (roomId === undefined) return;
      const status = !usePanelStore.getState().off.includes(id);
      knownColors[id] = hex;
      void send({ command: "update", id, color: hex, status }, roomId);
    };

    /** One device reply: an error shows as a notice, `state` updates the panel and the picker. */
    const onReply = (reply: Reply, roomId: number) => {
      if (!reply.ok) {
        showNotice(`dev:${reply.id}`, { kind: "warn", text: `${nameOf(reply.id)}: ${reply.message}` });
        setTimeout(() => clearNotice(`dev:${reply.id}`), 5000);
        return;
      }
      if (reply.command !== "state") return;
      const { id } = reply;
      const { color: hex, status } = reply.state;
      waits.answered(id);
      manual.answered(id);
      clearNotice(`dev:${id}`);
      // the name follows the device (renamed in another copy of the app)
      if (reply.info) syncName(id, roomId, reply.info.name);
      knownColors[id] = hex;
      // a picker tile switched this device: now that its color is known, send it
      const wanted = waits.takeColorWait(id);
      if (wanted !== undefined) {
        usePanelStore.getState().setDevicesOn([id], wanted, true);
        return sendUpdate(id, hex);
      }
      if (busy()) return; // the user is changing it right now: ours wins
      usePanelStore.getState().setDevicesOn([id], status, true);
      const driven = live.current.drivenIds;
      if (driven.length === 1 && driven[0] === id) live.current.onRemoteColor(hex);
    };

    const stopReading = readWhileVisible({
      token,
      onReply,
      // back to visible: ask the driven device again
      onResume: () => {
        const driven = live.current.drivenIds;
        if (driven.length === 1) askState(driven[0]);
      },
      onHide: waits.forget,
    });

    // power from anywhere (panel button, tab bar, picker tiles)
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
        } else if (knownColors[id]) sendUpdate(id, knownColors[id]);
        // not answering anyway: don't wait for its color, send with the panel's (the user: no
        // answer is no reason not to try)
        else if (noReply.has(id)) sendUpdate(id, live.current.color());
        else {
          // keep its color: learn it first, the reply sends the update
          waits.waitColor(id, !off.includes(id));
          askState(id);
        }
      }
    });

    // no reply in time: a picker ⏻ waiting for the color goes anyway, with the panel's color
    const watchdog = setInterval(() => {
      for (const id of waits.expired()) if (waits.takeColorWait(id) !== undefined) sendUpdate(id, live.current.color());
    }, 1000);

    api.current = { askState, askAll, sendUpdate };
    return () => {
      api.current = null;
      stopReading();
      offPower();
      clearInterval(watchdog);
      closeSender();
    };
  }, [token]);

  // the driven devices changed
  useEffect(() => {
    const sync = api.current;
    if (!sync || drivenIds.length === 0) return;
    if (single) {
      if (shouldAsk(drivenIds[0])) sync.askState(drivenIds[0]);
      return;
    }
    // several: all off together, then they move as one (the user); sent to the devices, not
    // just shown: each gets `update` with status false
    const fresh = newInSelection(drivenIds);
    if (fresh.length === 0) return;
    usePanelStore.getState().setDevicesOn(fresh, false, true);
    for (const id of fresh) sync.sendUpdate(id, knownColors[id] ?? color());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, token]);

  // poll the one driven device
  useEffect(() => {
    if (!single || !autoSync) return;
    const t = setInterval(() => {
      if (document.visibilityState !== "visible" || busy()) return;
      api.current?.askState(live.current.drivenIds[0]);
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
      for (const id of live.current.drivenIds) api.current?.sendUpdate(id, hex);
    }, SEND_DELAY_MS);
  };

  /** The device picker opened: ask every device for its on/off. */
  const askAll = () => api.current?.askAll();

  /** Manual sync (Auto sync off): ask every driven device for its state now. */
  const syncNow = () => {
    const sync = api.current;
    const ids = live.current.drivenIds;
    if (!sync || ids.length === 0 || !manual.start(ids)) return;
    touchedAt.current = 0; // a manual sync always applies the answer
    ids.forEach(sync.askState);
  };

  return { touchColor, askAll, syncNow, syncing: manual.syncing };
}

/** The manual sync button's spinner: on until every asked device answers, at most SYNC_WAIT_MS
 * (a silent device just doesn't answer). */
function useManualSync() {
  const [syncing, setSyncing] = useState(false);
  const wait = useRef<{ ids: Set<string>; timer: ReturnType<typeof setTimeout> } | null>(null);
  const done = () => {
    if (wait.current) clearTimeout(wait.current.timer);
    wait.current = null;
    setSyncing(false);
  };
  return {
    syncing,
    /** Starts waiting for these devices; false if a sync is already running. */
    start(ids: string[]) {
      if (wait.current) return false;
      wait.current = { ids: new Set(ids), timer: setTimeout(done, SYNC_WAIT_MS) };
      setSyncing(true);
      return true;
    },
    answered(id: string) {
      const w = wait.current;
      if (w && w.ids.delete(id) && w.ids.size === 0) done();
    },
  };
}
