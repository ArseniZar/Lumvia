export interface WifiNetwork {
  ssid: string;
  password: string;
  rssi?: number;
  encryptionType?: number;
  channel?: number;
  bssid?: string;
  hidden?: boolean;
}

export const EncryptionType = {
  NONE: 0,
  WEP: 1,
  WPA: 2,
  WPA2: 3,
  WPA3: 4,
} as const;

export type EncryptionType =
  (typeof EncryptionType)[keyof typeof EncryptionType];

export const SignalLevel = {
  VeryWeak: 1,
  Weak: 2,
  Medium: 3,
  Strong: 4,
  VeryStrong: 5,
} as const;

export type SignalLevel = (typeof SignalLevel)[keyof typeof SignalLevel];

export const ConnectState = {
  CONNECTING: -1,
  WL_NO_SHIELD: 255,
  WL_IDLE_STATUS: 0,
  WL_NO_SSID_AVAIL: 1,
  WL_SCAN_COMPLETED: 2,
  WL_CONNECTED: 3,
  WL_CONNECT_FAILED: 4,
  WL_CONNECTION_LOST: 5,
  WL_WRONG_PASSWORD: 6,
  WL_DISCONNECTED: 7,
} as const;

export type ConnectState = (typeof ConnectState)[keyof typeof ConnectState];

export const ScanState = {
  FAILED: -2,
  RUNNING: -1,
  COMPLETED: 0,
} as const;

export type ScanState = (typeof ScanState)[keyof typeof ScanState];

