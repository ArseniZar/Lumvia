import { useEffect, useRef, useState } from "preact/hooks";
import { api } from "@/lib/api";

const PERIOD_MS = 5000;
const TICKER = `setInterval(() => postMessage(0), ${PERIOD_MS})`;

type Phase = "open" | "paused" | "finishing" | "done";

function startHeartbeat() {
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
}

export function useSession() {
  const [phase, setPhase] = useState<Phase>("open");
  const [error, setError] = useState<string | null>(null);
  const stop = useRef<() => void>(undefined);

  useEffect(() => {
    if (phase !== "open") return;
    return (stop.current = startHeartbeat());
  }, [phase]);

  async function finish() {
    stop.current?.();
    setPhase("finishing");
    setError(null);
    try {
      await api.finish();
      setPhase("done");
    } catch (e) {
      setError((e as Error).message);
      setPhase("open");
    }
  }

  function pause() {
    stop.current?.();
    setPhase("paused");
  }

  const resume = () => setPhase((p) => (p === "paused" ? "open" : p));

  return { phase, error, finish, pause, resume };
}
