import { useEffect } from "preact/hooks";
import { api } from "@/lib/api";

const PERIOD_MS = 5000;
const TICKER = `setInterval(() => postMessage(0), ${PERIOD_MS})`;

export function useHeartbeat() {
  useEffect(() => {
    let pending: AbortController | undefined;
    const beat = () => {
      pending?.abort();
      pending = new AbortController();
      api.heartbeat(pending.signal).catch(() => {});
    };
    beat();

    try {
      const url = URL.createObjectURL(new Blob([TICKER], { type: "text/javascript" }));
      const worker = new Worker(url);
      worker.onmessage = beat;
      return () => (worker.terminate(), URL.revokeObjectURL(url), pending?.abort());
    } catch {
      const id = setInterval(beat, PERIOD_MS);
      return () => (clearInterval(id), pending?.abort());
    }
  }, []);
}
