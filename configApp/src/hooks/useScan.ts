import { useEffect, useRef, useState } from "preact/hooks";
import { api, type WifiNetwork } from "@/lib/api";
import { sleep } from "@/lib/utils";
import { uniqueNetworks } from "@/lib/wifi";

const POLL_MS = 1000;

/** `networks` is `null` while scanning. Starts a scan on mount. */
export function useScan() {
  const [networks, setNetworks] = useState<WifiNetwork[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const run = useRef(0); // a newer scan stops the older polling loop

  async function scan() {
    const id = ++run.current;
    setNetworks(null);
    setError(null);
    try {
      if (!(await api.startScan())) throw new Error("Device is busy, try again.");
      while (run.current === id) {
        const result = await api.getScan();
        if (result) return setNetworks(uniqueNetworks(result));
        await sleep(POLL_MS);
      }
    } catch (e) {
      if (run.current !== id) return;
      setNetworks([]);
      setError((e as Error).message);
    }
  }

  useEffect(() => {
    scan();
  }, []);

  return { networks, error, scan };
}
