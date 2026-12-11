import { Check } from "lucide-preact";

export function SetupDone() {
  return (
    <div class="flex animate-in flex-col items-center gap-4 px-6 py-10 text-center">
      <div class="flex size-14 animate-pop items-center justify-center rounded-full bg-success/15 text-success">
        <Check size={28} />
      </div>
      <div class="space-y-1">
        <h2 class="text-lg font-semibold">Setup complete</h2>
        <p class="text-sm text-muted-foreground">
          The controller will leave setup mode once it is on Wi-Fi, and its hotspot will turn off. Reconnect your phone
          to your usual network. You can close this page.
        </p>
      </div>
    </div>
  );
}
