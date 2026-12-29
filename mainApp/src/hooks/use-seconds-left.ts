import { useEffect, useState } from "react";

/** Whole seconds until `until` (ms), updated 4× a second; 0 without one or once it's over. */
export function useSecondsLeft(until?: number) {
  const calc = () => (until ? Math.max(0, Math.ceil((until - Date.now()) / 1000)) : 0);
  const [left, setLeft] = useState(calc);
  useEffect(() => {
    if (!until) return;
    setLeft(calc());
    const t = setInterval(() => setLeft(calc()), 250);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [until]);
  return left;
}
