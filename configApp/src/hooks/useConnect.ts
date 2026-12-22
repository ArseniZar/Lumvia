import { useRef, useState } from "preact/hooks";
import { api, WL } from "@/lib/api";
import { sleep } from "@/lib/utils";
import type { ConnectState } from "@/components/ConnectStatus";

const POLL_MS = 1000;
const TIMEOUT_MS = 30_000;
const MAX_IDLE_POLLS = 3;

const FAIL_REASONS: Record<number, string> = {
  [WL.WRONG_PASSWORD]: "Wrong password.",
  [WL.NO_SSID_AVAIL]: "Network not found. Make sure it's in range.",
  [WL.CONNECT_FAILED]: "The network rejected the connection.",
};

export function useConnect() {
  const [state, setState] = useState<ConnectState | null>(null);
  const run = useRef(0);

  async function connect(ssid: string, password: string) {
    const id = ++run.current;
    const fail = (reason: string) => run.current === id && setState({ ssid, phase: "failed", reason });
    setState({ ssid, phase: "connecting" });

    try {
      if (!(await api.connect(ssid, password))) return fail("The device couldn't start connecting.");
    } catch (e) {
      return fail((e as Error).message);
    }

    const deadline = Date.now() + TIMEOUT_MS;
    let idlePolls = 0;
    while (run.current === id && Date.now() < deadline) {
      await sleep(POLL_MS);
      const code = await api.getStatus().catch(() => null);
      if (code === WL.CONNECTED) return setState({ ssid, phase: "connected" });
      if (code !== null && FAIL_REASONS[code]) return fail(FAIL_REASONS[code]);
      idlePolls = code === WL.IDLE ? idlePolls + 1 : 0;
      if (idlePolls === MAX_IDLE_POLLS) return fail("Couldn't join the network. Check the password and try again.");
    }
    fail("Timed out. Check the password and that the network is in range.");
  }

  return { state, setState, connect };
}
