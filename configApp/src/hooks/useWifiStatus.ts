import { useEffect, useState } from "preact/hooks";
import { api, WL } from "@/lib/api";
import { sleep } from "@/lib/utils";

const POLL_MS = 5000;

export type WifiStatus = { state: "connected"; ssid: string } | { state: "connecting" | "disconnected" | "unreachable" };

export function useWifiStatus(active: boolean) {
  const [status, setStatus] = useState<WifiStatus | null>(null);

  useEffect(() => {
    if (!active) return;
    let stopped = false;
    let ssid: string | null = null;

    async function read(): Promise<WifiStatus> {
      const code = await api.getStatus();
      if (code !== WL.CONNECTED) {
        ssid = null;
        return { state: code === WL.CONNECTING ? "connecting" : "disconnected" };
      }
      ssid ??= (await api.getNetworkConfig()).ssid;
      return { state: "connected", ssid };
    }

    (async () => {
      while (!stopped) {
        const next = await read().catch((): WifiStatus => ({ state: "unreachable" }));
        if (stopped) return;
        setStatus(next);
        await sleep(POLL_MS);
      }
    })();
    return () => {
      stopped = true;
    };
  }, [active]);

  return status;
}
