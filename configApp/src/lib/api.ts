
export interface WifiNetwork {
  ssid: string;
  rssi: number;
  encryptionType: number;
  channel: number;
  bssid: string;
  hidden: boolean;
}

export interface LedConfig {
  countLed: number;
  deviceName: string;
}

export interface NetworkConfig {
  ssid: string;
  apSsid: string;
  mdnsName: string;
}

type NetworkChanges = Partial<Omit<NetworkConfig, "ssid"> & { apPassword: string }>;

export class UnreachableError extends Error {}

const UNREACHABLE = "Can't reach the device.";
const AP_RESTART_TIMEOUT_MS = 6000;
const UPLOAD_TIMEOUT_MS = 180_000;

function timeoutSignal(ms: number) {
  const controller = new AbortController();
  setTimeout(() => controller.abort(), ms);
  return controller.signal;
}

export const WL = {
  IDLE: 0,
  NO_SSID_AVAIL: 1,
  CONNECTED: 3,
  CONNECT_FAILED: 4,
  WRONG_PASSWORD: 6,
  CONNECTING: 8,
} as const;

const SCAN_FAILED = -2;

type ErrorBody = { message?: string };

async function request<T>(method: "GET" | "POST" | "PATCH" | "DELETE", path: string, data?: object, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${__API_URL__}/api/v1${path}`, {
    method,
    signal,
    headers: data ? { "Content-Type": "application/json" } : undefined,
    body: data && JSON.stringify(data),
  }).catch(() => {
    throw new UnreachableError(UNREACHABLE);
  });
  if (res.status === 204) return undefined as T;
  const json: unknown = await res.json().catch(() => null);
  if (!res.ok) throw new Error((json as ErrorBody | null)?.message || `HTTP ${res.status}`);
  if (json === null) throw new Error(`Unexpected response from the device (HTTP ${res.status}).`);
  return json as T;
}

function uploadFirmware(file: File, onProgress: (share: number) => void, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const unreachable = () => reject(new UnreachableError(UNREACHABLE));
    xhr.open("POST", `${__API_URL__}/api/v1/firmware`);
    xhr.setRequestHeader("Content-Type", "application/octet-stream");
    xhr.timeout = UPLOAD_TIMEOUT_MS;
    xhr.upload.onprogress = (e) => onProgress(e.loaded / e.total);
    xhr.onerror = xhr.ontimeout = xhr.onabort = unreachable;
    xhr.onload = () => {
      if (xhr.status === 204) return resolve();
      let message: string | undefined;
      try {
        message = (JSON.parse(xhr.responseText) as ErrorBody).message;
      } catch {}
      reject(new Error(message || `HTTP ${xhr.status}`));
    };
    signal.addEventListener("abort", () => xhr.abort());
    xhr.send(file);
  });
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

  getNetworkConfig: () =>
    request<{ config: NetworkConfig }>("GET", "/config/network", undefined, timeoutSignal(AP_RESTART_TIMEOUT_MS)).then(
      (r) => r.config,
    ),
  updateNetworkConfig: (changes: NetworkChanges) =>
    request<void>("PATCH", "/config/network", changes, timeoutSignal(AP_RESTART_TIMEOUT_MS)),
  resetNetworkConfig: () => request<void>("DELETE", "/config/network", undefined, timeoutSignal(AP_RESTART_TIMEOUT_MS)),

  uploadFirmware,

  getLedConfig: () => request<{ config: LedConfig }>("GET", "/config/deviceled").then((r) => r.config),
  updateLedConfig: (changes: Partial<LedConfig>) => request<void>("PATCH", "/config/deviceled", changes),
  resetLedConfig: () => request<void>("DELETE", "/config/deviceled"),

  updateTelegramConfig: (changes: { token: string }) => request<void>("PATCH", "/config/telegrambot", changes),
  resetTelegramConfig: () => request<void>("DELETE", "/config/telegrambot"),
};

if (import.meta.env.MODE === "mock") {
  const { mockApi } = await import("./mock");
  Object.assign(api, mockApi);
}
