
export interface WifiNetwork {
  ssid: string;
  rssi: number;
  encryptionType: number;
  channel: number;
  bssid: string;
  hidden: boolean;
}

export const WL = {
  NO_SSID_AVAIL: 1,
  CONNECTED: 3,
  CONNECT_FAILED: 4,
  WRONG_PASSWORD: 6,
} as const;

const SCAN_FAILED = -2;

type ErrorBody = { message?: string };

async function request<T>(method: "GET" | "POST", path: string, data?: object, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${__API_URL__}/api/v1${path}`, {
    method,
    signal,
    headers: data ? { "Content-Type": "application/json" } : undefined,
    body: data && JSON.stringify(data),
  }).catch(() => {
    throw new Error("Can't reach the device.");
  });
  if (res.status === 204) return undefined as T;
  const json: unknown = await res.json().catch(() => null);
  if (!res.ok) throw new Error((json as ErrorBody | null)?.message || `HTTP ${res.status}`);
  if (json === null) throw new Error(`Unexpected response from the device (HTTP ${res.status}).`);
  return json as T;
}

export const api = {
  startScan: () =>
    request<{ scan: { started: boolean } }>("POST", "/network/scan").then((r) => r.scan.started),

  getScan: async (): Promise<WifiNetwork[] | null> => {
    const r = await request<{ networks: WifiNetwork[] } | { status: { code: number } }>("GET", "/network/scan");
    if ("networks" in r) return r.networks;
    if (r.status.code === SCAN_FAILED) throw new Error("Scan failed");
    return null;
  },

  connect: (ssid: string, password: string) =>
    request<{ connect: { started: boolean } }>("POST", "/network/connect", { ssid, password }).then(
      (r) => r.connect.started,
    ),

  heartbeat: (signal?: AbortSignal) => request<void>("POST", "/session/heartbeat", undefined, signal),
  finish: () => request<void>("POST", "/session/finish"),
  getStatus:() => request<{ status: { code: number } }>("GET", "/network/connect").then((r) => r.status.code),
};

if (import.meta.env.MODE === "mock") {
  const { mockApi } = await import("./mock");
  Object.assign(api, mockApi);
}
