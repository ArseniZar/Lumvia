// Type-only: a runtime import of api.ts would deadlock its top-level await.
import type { api, WifiNetwork } from "./api";

// wl_status_t: 7 disconnected, 6 wrong password, 3 connected
const DISCONNECTED = 7;
const WRONG_PASSWORD = 6;
const CONNECTED = 3;

const NETWORKS: WifiNetwork[] = [
  { ssid: "Home_5G", rssi: -45, encryptionType: 4, channel: 6, bssid: "1A:2B:3C:4D:5E:6F", hidden: false },
  { ssid: "Keenetic_Office", rssi: -62, encryptionType: 4, channel: 1, bssid: "A2:B4:C6:D8:E0:F2", hidden: false },
  { ssid: "Cafe Free WiFi", rssi: -71, encryptionType: 7, channel: 11, bssid: "BB:CC:DD:EE:FF:00", hidden: false },
  { ssid: "Neighbor", rssi: -88, encryptionType: 2, channel: 9, bssid: "99:88:77:66:55:44", hidden: false },
  // Edge cases: max-length SSID without spaces, hidden network (filtered out), a long tail of networks.
  { ssid: "TP-LINK_EXTENDER_2.4GHz_ABCDEF12", rssi: -58, encryptionType: 4, channel: 3, bssid: "10:20:30:40:50:60", hidden: false },
  { ssid: "", rssi: -60, encryptionType: 4, channel: 5, bssid: "AA:AA:AA:AA:AA:AA", hidden: true },
  ...Array.from({ length: 12 }, (_, i) => ({
    ssid: `Apartment ${i + 101}`, rssi: -75 - i, encryptionType: 4, channel: 1, bssid: `00:00:00:00:00:${i}`, hidden: false,
  })),
];

let scanDoneAt = 0;
let connectDoneAt = 0;
let lastPassword = "";

const delay = <T>(value: T) => new Promise<T>((r) => setTimeout(() => r(value), 150));

export const mockApi: typeof api = {
  startScan: () => ((scanDoneAt = Date.now() + 2500), delay(true)),
  getScan: () => delay(Date.now() < scanDoneAt ? null : NETWORKS),
  connect: (_ssid, password) => ((connectDoneAt = Date.now() + 3000), (lastPassword = password), delay(true)),
  getStatus: () =>
    delay(Date.now() < connectDoneAt ? DISCONNECTED : lastPassword === "wrongpass" ? WRONG_PASSWORD : CONNECTED),
};
