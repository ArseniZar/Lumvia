import type { WifiNetwork } from "./api";

const ENC_OPEN = 7;
export const isSecured = (n: WifiNetwork) => n.encryptionType !== ENC_OPEN;

export const signalBars = (rssi: number) => (rssi >= -55 ? 3 : rssi >= -67 ? 2 : rssi >= -78 ? 1 : 0);

export function uniqueNetworks(list: WifiNetwork[]): WifiNetwork[] {
  const best = new Map<string, WifiNetwork>();
  for (const n of list) {
    if (!n.ssid) continue;
    const prev = best.get(n.ssid);
    if (!prev || n.rssi > prev.rssi) best.set(n.ssid, n);
  }
  return [...best.values()].sort((a, b) => b.rssi - a.rssi);
}
