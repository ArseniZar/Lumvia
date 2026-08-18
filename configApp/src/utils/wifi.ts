import { ConnectState, EncryptionType, ScanState, SignalLevel, type WifiNetwork } from "@/types";

export const isEqualWifiNetwork = (
  a: WifiNetwork | null | undefined,
  b: WifiNetwork | null | undefined,
): boolean => {
  if (!a || !b) return false;

  return a.bssid ? a.bssid === b.bssid : a.ssid === b.ssid;
};

export const getWifiNetworkId = (network: WifiNetwork): string => {
  return network.bssid || network.ssid;
};

export const isValidSsid = (ssid?: string): boolean => {
  return Boolean(ssid && ssid.trim().length > 0);
};

export const isValidPassword = (password?: string): boolean => {
  return Boolean(password && password.length >= 8);
};

export const isNetworkValid = (network: {
  ssid?: string;
  password?: string;
}): boolean => {
  const ssidValid = isValidSsid(network.ssid);
  const passwordValid = isValidPassword(network.password);

  return ssidValid && passwordValid;
};

export const getSignalLevel = (rssi?: number): SignalLevel | null => {
  if (rssi === undefined || rssi === null) return null;
  if (rssi >= -50) return SignalLevel.VeryStrong;
  if (rssi >= -60) return SignalLevel.Strong;
  if (rssi >= -70) return SignalLevel.Medium;
  if (rssi >= -80) return SignalLevel.Weak;
  return SignalLevel.VeryWeak;
};

export const getEncryptionType = (encryptionType?: number): EncryptionType => {
  if (encryptionType === undefined || encryptionType === null) {
    return EncryptionType.NONE;
  }
  const isValidType = Object.values(EncryptionType).includes(
    encryptionType as EncryptionType,
  );
  return isValidType ? (encryptionType as EncryptionType) : EncryptionType.NONE;
};

export const getWifiStateFlags = (
  state: ConnectState,
): {
  isConnecting: boolean;
  isConnected: boolean;
  isError: boolean;
  isDisconnected: boolean;
} => {
  return {
    isConnecting:
      state === ConnectState.CONNECTING ||
      state === ConnectState.WL_IDLE_STATUS,

    isConnected: state === ConnectState.WL_CONNECTED,

    isError:
      state === ConnectState.WL_CONNECT_FAILED ||
      state === ConnectState.WL_WRONG_PASSWORD ||
      state === ConnectState.WL_NO_SSID_AVAIL,

    isDisconnected:
      state === ConnectState.WL_DISCONNECTED ||
      state === ConnectState.WL_CONNECTION_LOST ||
      state === ConnectState.WL_NO_SHIELD ||
      state === ConnectState.WL_SCAN_COMPLETED,
  };
};

export const getScanStateFlags = (
  state: ScanState,
): {
  isRunning: boolean;
  isFinished: boolean;
} => {
  return {
    isRunning: state === ScanState.RUNNING,
    isFinished: state === ScanState.COMPLETED || state === ScanState.FAILED,
  };
};