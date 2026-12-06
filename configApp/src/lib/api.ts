// Firmware API: ../src/app/App.cpp → registerEndpoints

export interface WifiNetwork {
  ssid: string;
  rssi: number;
  /** ESP8266 values: 7 = open */
  encryptionType: number;
  channel: number;
  bssid: string;
  hidden: boolean;
}

/** ESP8266 `wl_status_t` */
export const WL = {
  NO_SSID_AVAIL: 1,
  CONNECTED: 3,
  CONNECT_FAILED: 4,
  WRONG_PASSWORD: 6,
} as const;

const SCAN_RUNNING = -1;

type Envelope<T> =
  | { ok: true; result: T }
  | { ok: false; error_code: number; message: string };

async function request<T>(path: string, body?: object): Promise<T> {
  const res = await fetch(`${__API_URL__}/api/v1${path}`, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body && JSON.stringify(body),
  }).catch(() => {
    throw new Error("Can't reach the device.");
  });
  const json = (await res.json()) as Envelope<T>;
  if (!json.ok) throw new Error(json.message || `HTTP ${res.status}`);
  return json.result;
}

export const api = {
  startScan: () =>
    request<{ scan: { started: boolean } }>("/network/scan", {}).then((r) => r.scan.started),

  /** `null` while the scan is still running. Throws if it failed. */
  getScan: async (): Promise<WifiNetwork[] | null> => {
    const r = await request<{ networks: WifiNetwork[] } | { status: { code: number } }>("/network/scan");
    if ("networks" in r) return r.networks;
    if (r.status.code === SCAN_RUNNING) return null;
    throw new Error("Scan failed");
  },

  connect: (ssid: string, password: string) =>
    request<{ connect: { started: boolean } }>("/network/connect", { ssid, password }).then(
      (r) => r.connect.started,
    ),

  getStatus: () => request<{ status: { code: number } }>("/network/connect").then((r) => r.status.code),
};

if (import.meta.env.MODE === "mock") {
  const { mockApi } = await import("./mock");
  Object.assign(api, mockApi);
}
