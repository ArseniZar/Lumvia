import type { api, LedConfig, NetworkConfig, WifiNetwork } from "./api";

const CONNECTING = 8;
const WRONG_PASSWORD = 6;
const CONNECTED = 3;

const NETWORKS: WifiNetwork[] = [
  { ssid: "Home_5G", rssi: -45, encryptionType: 4, channel: 6, bssid: "1A:2B:3C:4D:5E:6F", hidden: false },
  { ssid: "Keenetic_Office", rssi: -62, encryptionType: 4, channel: 1, bssid: "A2:B4:C6:D8:E0:F2", hidden: false },
  { ssid: "Cafe Free WiFi", rssi: -71, encryptionType: 7, channel: 11, bssid: "BB:CC:DD:EE:FF:00", hidden: false },
  { ssid: "Neighbor", rssi: -88, encryptionType: 2, channel: 9, bssid: "99:88:77:66:55:44", hidden: false },
  { ssid: "TP-LINK_EXTENDER_2.4GHz_ABCDEF12", rssi: -58, encryptionType: 4, channel: 3, bssid: "10:20:30:40:50:60", hidden: false },
  { ssid: "", rssi: -60, encryptionType: 4, channel: 5, bssid: "AA:AA:AA:AA:AA:AA", hidden: true },
  ...Array.from({ length: 12 }, (_, i) => ({
    ssid: `Apartment ${i + 101}`, rssi: -75 - i, encryptionType: 4, channel: 1, bssid: `00:00:00:00:00:${i}`, hidden: false,
  })),
];

let scanDoneAt = 0;
let connectDoneAt = 0;
let lastPassword = "";

const DEFAULT_LED: LedConfig = { countLed: 40, deviceName: "Led" };
let led = DEFAULT_LED;

const DEFAULT_NETWORK = { apSsid: "Lumvia", mdnsName: "lumvia" };
let network: NetworkConfig = { ssid: "Home_5G", ...DEFAULT_NETWORK };

const delay = <T>(value: T) => new Promise<T>((r) => setTimeout(() => r(value), 150));

export const mockApi: typeof api = {
  startScan: () => ((scanDoneAt = Date.now() + 2500), delay(true)),
  getScan: () => delay(Date.now() < scanDoneAt ? null : NETWORKS),
  connect: (ssid, password) =>
    ((connectDoneAt = Date.now() + 3000), (network = { ...network, ssid }), (lastPassword = password), delay(true)),
  heartbeat: () => delay(undefined),
  finish: () => delay(undefined),
  getStatus: () =>
    delay(Date.now() < connectDoneAt ? CONNECTING : lastPassword === "wrongpass" ? WRONG_PASSWORD : CONNECTED),
  getNetworkConfig: () => delay(network),
  updateNetworkConfig: ({ apPassword: _, ...changes }) => ((network = { ...network, ...changes }), delay(undefined)),
  resetNetworkConfig: () => ((network = { ...network, ...DEFAULT_NETWORK }), delay(undefined)),
  uploadFirmware: async (_file, onProgress) => {
    for (let i = 1; i <= 20; i++) {
      await delay(undefined);
      onProgress(i / 20);
    }
    await delay(undefined);
  },
  getLedConfig: () => delay(led),
  updateLedConfig: (changes) => ((led = { ...led, ...changes }), delay(undefined)),
  resetLedConfig: () => ((led = DEFAULT_LED), delay(undefined)),
  updateTelegramConfig: () => delay(undefined),
  resetTelegramConfig: () => delay(undefined),
};
