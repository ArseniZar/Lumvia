import { Spotlight } from "@/components/Spotlight";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { LEAVE_MS, useWelcome } from "./hooks/use-welcome";

/** Welcome: the logo, a greeting and Start. Logic in useWelcome. */
export function WelcomeScreen() {
  const { greeting, leaving, start } = useWelcome();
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
        <p className="text-muted-foreground">{greeting}</p>
      </header>
      <Button size="cta" onClick={start}>
        Start
      </Button>
    </div>
  );
}
