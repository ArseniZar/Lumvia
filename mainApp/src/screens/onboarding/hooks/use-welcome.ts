import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { VT } from "@/lib/nav-transition";
import { telegramFirstName } from "@/lib/telegram/mini-app";
import { useAppStore } from "@/store/app-store";

/** Welcome fades out before the token screen fades in (the user: the switch was abrupt). */
export const LEAVE_MS = 300;

/** Welcome: the greeting and Start (fade out, then the token screen). */
export function useWelcome() {
  const navigate = useNavigate();
  const setWelcomeSeen = useAppStore((s) => s.setWelcomeSeen);
  const [leaving, setLeaving] = useState(false);
  // welcomeSeen is set once this screen is gone: set earlier, the OnlyBeforeWelcome guard would
  // redirect (/ → /setup/token) and the transition would be lost
  const started = useRef(false);
  useEffect(() => () => void (started.current && setWelcomeSeen()), [setWelcomeSeen]);

  const start = () => {
    if (leaving) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setLeaving(true);
    setTimeout(
      () => {
        started.current = true;
        navigate("/setup/token", { ...VT, replace: true });
      },
      reduced ? 0 : LEAVE_MS,
    );
  };

  return { greeting: telegramFirstName ? `Welcome, ${telegramFirstName}` : "Welcome", leaving, start };
}
