import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { Spotlight } from "@/components/Spotlight";
import { Button } from "@/components/ui/button";
import { telegramFirstName } from "@/lib/telegram/mini-app";
import { useAppStore } from "@/store/app-store";
import { VT } from "@/lib/nav-transition";
import { cn } from "@/lib/utils";

/** Welcome fades out before the token screen fades in (the user: the switch was abrupt). */
const LEAVE_MS = 300;

export function WelcomeScreen() {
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

  return (
    <div
      style={{ transitionDuration: `${LEAVE_MS}ms` }}
      className={cn(
        "flex flex-1 flex-col justify-center gap-10 transition-[opacity,translate] ease-in motion-reduce:transition-none",
        leaving && "-translate-y-2 opacity-0",
      )}
    >
      <header className="relative isolate flex flex-col items-center gap-3 text-center">
        <Spotlight />
        {/* Wordmark as the logo. pl = tracking, so the letter-spaced word stays optically centred. */}
        <h1 className="pl-[0.35em] text-3xl font-light sm:text-4xl tracking-[0.35em] uppercase">
          Lumvia
        </h1>
        <p className="text-muted-foreground">{telegramFirstName ? `Welcome, ${telegramFirstName}` : "Welcome"}</p>
      </header>
      <Button size="cta" onClick={start}>
        Start
      </Button>
    </div>
  );
}
