import { useLayoutEffect } from "preact/hooks";
import { RefreshCw } from "lucide-preact";
import { cn } from "@/lib/utils";
import { isSecured } from "@/lib/wifi";
import { useScan } from "@/hooks/useScan";
import { useConnect } from "@/hooks/useConnect";
import { useNavigation, type Screen } from "@/hooks/useNavigation";
import { useSession } from "@/hooks/useSession";
import { useWifiStatus } from "@/hooks/useWifiStatus";
import { BackButton } from "@/components/ui/back-button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { Menu } from "@/components/Menu";
import { NetworkMenu } from "@/components/NetworkMenu";
import { NetworkList } from "@/components/NetworkList";
import { NetworkForm } from "@/components/NetworkForm";
import { ConnectStatus } from "@/components/ConnectStatus";
import { AccessPointSettings } from "@/components/AccessPointSettings";
import { FirmwareUpdate } from "@/components/FirmwareUpdate";
import { LedSettings } from "@/components/LedSettings";
import { MdnsSettings } from "@/components/MdnsSettings";
import { SetupDone } from "@/components/SetupDone";
import { TelegramSettings } from "@/components/TelegramSettings";
import { Toaster } from "@/components/ui/toast";

const WIFI_HEADER = ["Wi-Fi", "Choose the network your Lumvia controller should join."];
const HEADERS = {
  menu: ["Settings", "Choose what you want to change."],
  network: ["Network", "Wi-Fi, access point and local address."],
  wifi: WIFI_HEADER,
  join: WIFI_HEADER,
  led: ["LED strip", "Changes are saved on the controller."],
  firmware: ["Firmware update", "Upload a firmware file from your phone or computer."],
  ap: ["Access point", "The controller's own Wi-Fi, used for setup."],
  mdns: ["mDNS", "How to find the controller in your home network."],
  telegram: ["Telegram bot", "The bot you use to control the lights."],
};

export function App() {
  const { networks, scanning, scan } = useScan();
  const connection = useConnect();
  const session = useSession();
  const { screen, push, back, toMenu } = useNavigation();
  const done = session.phase === "done";
  const wifi = useWifiStatus((screen.name === "menu" || screen.name === "network") && !done);
  const [title, subtitle] = done ? ["Settings", ""] : HEADERS[screen.name];

  useLayoutEffect(() => {
    connection.setState((c) => (c?.phase === "connecting" ? c : null));
  }, [screen]);

  function open(name: Exclude<Screen["name"], "join">) {
    if (name === "wifi" && !networks && connection.state?.phase !== "connecting") scan();
    push({ name });
  }

  return (
    <main class="mx-auto flex max-w-md flex-col gap-6 pt-[max(2.5rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[max(2.5rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] max-[360px]:gap-4 max-[360px]:pt-6">
      <header class="space-y-1 px-1">
        <div class="flex items-start justify-between gap-3">
          <div class="space-y-1">
            <p class="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">
              Lumvia
            </p>
            <h1 class="text-2xl font-semibold tracking-tight">{title}</h1>
          </div>
          {!done && session.phase !== "paused" && (
            <Button variant="outline" class="h-9 shrink-0" disabled={session.phase === "finishing"} onClick={session.finish}>
              {session.phase === "finishing" && <Spinner />}
              Close
            </Button>
          )}
        </div>
        <p class="text-sm text-muted-foreground">{subtitle}</p>
      </header>

      <Card class="beam">
        {done ? (
          <SetupDone />
        ) : screen.name === "menu" ? (
          <Menu wifi={wifi} onPick={open} />
        ) : screen.name === "network" ? (
          <NetworkMenu wifi={wifi} onPick={open} onBack={back} />
        ) : screen.name === "led" ? (
          <LedSettings onBack={back} />
        ) : screen.name === "firmware" ? (
          <FirmwareUpdate onPause={session.pause} onResume={session.resume} onBack={back} />
        ) : screen.name === "ap" ? (
          <AccessPointSettings onBack={back} onMenu={toMenu} />
        ) : screen.name === "mdns" ? (
          <MdnsSettings onBack={back} />
        ) : screen.name === "telegram" ? (
          <TelegramSettings onBack={back} />
        ) : connection.state ? (
          <ConnectStatus state={connection.state} onBack={() => connection.setState(null)} onMenu={toMenu} />
        ) : (
          <>
            {screen.name === "join" && <NetworkForm {...screen} onSubmit={connection.connect} onBack={back} />}
            <div hidden={screen.name === "join"}>
              <div class="flex items-center justify-between border-b border-border px-4 py-1">
                <BackButton label="Network" onClick={back} />
                <Button variant="ghost" size="icon" class="-mr-2.5" aria-label="Rescan" disabled={scanning} onClick={scan}>
                  <RefreshCw size={16} class={cn(scanning && "animate-spin")} />
                </Button>
              </div>
              <NetworkList
                networks={networks}
                onPick={(n) => push(n ? { name: "join", ssid: n.ssid, secured: isSecured(n) } : { name: "join", secured: true })}
              />
            </div>
          </>
        )}
      </Card>
      <Toaster />
    </main>
  );
}
