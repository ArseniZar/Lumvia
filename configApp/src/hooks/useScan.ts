import { useRef, useState } from "preact/hooks";
import { api, type WifiNetwork } from "@/lib/api";
import { sleep } from "@/lib/utils";
import { uniqueNetworks } from "@/lib/wifi";

const POLL_MS = 1000;

export function useScan() {
  const [networks, setNetworks] = useState<WifiNetwork[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const run = useRef(0);

  async function scan() {
    const id = ++run.current;
    setScanning(true);
    setNetworks(null);
    setError(null);
    try {
      if (!(await api.startScan())) throw new Error("Device is busy, try again.");
      while (run.current === id) {
        const result = await api.getScan();
        if (result) {
          setNetworks(uniqueNetworks(result));
          break;
        }
        await sleep(POLL_MS);
      }
    } catch (e) {
      if (run.current !== id) return;
      setNetworks([]);
      setError((e as Error).message);
    }
    if (run.current === id) setScanning(false);
  }

  return { networks, scanning, error, scan };
}
