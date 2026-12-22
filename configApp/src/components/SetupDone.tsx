import { LogOut } from "lucide-preact";
import { StatusScreen } from "@/components/ui/status-screen";

export function SetupDone() {
  return (
    <StatusScreen icon={<LogOut size={26} />} title="Settings closed">
      The controller will leave setup mode once it is on Wi-Fi, and its hotspot will turn off. Reconnect your phone to
      your usual network. You can close this page.
    </StatusScreen>
  );
}
