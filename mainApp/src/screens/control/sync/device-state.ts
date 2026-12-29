// What Control knows about the devices. No React. Module level (kept across page switches,
// not persisted), except the waits, which belong to one open Control (createWaits).
import { useAppStore } from "@/store/app-store";

/** A device that hasn't answered `state` within this counts as not answering (nothing is shown,
 * the user: a ⚠ was no use since commands go anyway); it only stops waiting for its color. */
export const REPLY_MS = 5_000;

/** Last known color per device (from `state` or our own `update`). */
export const knownColors: Record<string, string> = {};
/** Devices that didn't answer their last `state`: power from a picker tile goes without waiting. */
export const noReply = new Set<string>();

/** The one device last asked for `state` on showing Control / switching. */
let askedFor: string | null = null;
/** Devices of the current multi-device selection already switched off. */
let readied = new Set<string>();

/** One device driven: whether to ask it for `state` now. Only the first show of Control in the
 * session and every switch to another device (the user); coming back with the same one: no. */
export function shouldAsk(id: string) {
  readied = new Set();
  if (askedFor === id) return false;
  askedFor = id;
  return true;
}

/** Several devices driven: the ones new to the selection (they get switched off). Multiple applies
 * every tap at once, and coming back to Control with the same devices must not switch them off
 * again. */
export function newInSelection(ids: string[]) {
  askedFor = null;
  const fresh = ids.filter((id) => !readied.has(id));
  readied = new Set(ids);
  return fresh;
}

/** A `state` reply carries the device's name: if it changed (renamed elsewhere), take it. */
export function syncName(id: string, roomId: number, name: string) {
  const app = useAppStore.getState();
  const device = app.devices.find((d) => d.id === id && d.roomId === roomId);
  if (device && name && device.name !== name) app.renameDevice(id, roomId, name);
}

/**
 * One open Control's waits: `state` sent and not answered yet, and power switched on a picker
 * tile for a device whose color isn't known yet (sent once the color comes, or the wait ends).
 */
export function createWaits() {
  let asked: Record<string, number> = {};
  const colorWait: Record<string, boolean> = {};
  return {
    /** `state` sent. An earlier one still waiting keeps its time: asking again (poll, sync,
     * switch) would otherwise restart the wait and a silent device would never time out. */
    asked(id: string) {
      if (!(id in asked)) asked[id] = Date.now();
    },
    answered(id: string) {
      delete asked[id];
      noReply.delete(id);
    },
    /** Nobody reads the answers now (page hidden): hidden time doesn't count as not answering. */
    forget() {
      asked = {};
    },
    /** The devices whose wait just ran out; they now count as not answering. */
    expired() {
      const now = Date.now();
      const out = Object.keys(asked).filter((id) => now - asked[id] >= REPLY_MS);
      for (const id of out) {
        delete asked[id];
        noReply.add(id);
      }
      return out;
    },
    /** Power for this device waits for its color: `on` is the wanted status. */
    waitColor(id: string, on: boolean) {
      colorWait[id] = on;
    },
    /** The wanted status if power was waiting for this device's color (and the wait ends). */
    takeColorWait(id: string): boolean | undefined {
      if (!(id in colorWait)) return undefined;
      const on = colorWait[id];
      delete colorWait[id];
      return on;
    },
  };
}
