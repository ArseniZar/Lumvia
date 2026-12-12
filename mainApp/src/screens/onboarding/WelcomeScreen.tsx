import { useNavigate } from "react-router";
import { Spotlight } from "@/components/Spotlight";
import { Button } from "@/components/ui/button";
import { telegramFirstName } from "@/lib/telegram/mini-app";
import { useAppStore } from "@/store/app-store";
import { VT } from "@/lib/nav-transition";

export function WelcomeScreen() {
  const navigate = useNavigate();
  const setWelcomeSeen = useAppStore((s) => s.setWelcomeSeen);

  const start = () => {
    setWelcomeSeen();
    navigate("/setup/token", { ...VT, replace: true });
  };

  return (
    <div className="flex flex-1 flex-col justify-center gap-10">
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
