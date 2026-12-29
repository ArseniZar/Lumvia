import type { ReactNode } from "react";
import type { Back } from "@/app/back";
import { useSwipeBack } from "@/app/hooks/use-swipe-back";
import { UnderContext } from "@/app/under-context";
import { ControlScreen } from "@/screens/control/ControlScreen";
import { EffectsScreen } from "@/screens/effects/EffectsScreen";
import { TokenScreen } from "@/screens/onboarding/TokenScreen";
import { AddRoomScreen } from "@/screens/rooms/AddRoomScreen";
import { SettingsScreen } from "@/screens/settings/SettingsScreen";

/** The screens Back can lead to (app/back.ts, the tabs' Back in Telegram). */
const SCREENS: Record<string, () => ReactNode> = {
  "/": () => <ControlScreen />,
  "/effects": () => <EffectsScreen />,
  "/settings": () => <SettingsScreen />,
  "/settings/token": () => <SettingsScreen page="token" />,
  "/settings/rooms": () => <SettingsScreen page="rooms" />,
  "/settings/devices": () => <SettingsScreen page="devices" />,
  "/setup/token": () => <TokenScreen />,
  "/setup/room": () => <AddRoomScreen />,
};

/**
 * iOS-style swipe back (Telegram on iOS only): the page follows the finger, the screen Back leads
 * to shows under it. The gesture is in useSwipeBack; this draws the two layers.
 */
export function SwipeBack({ back, enabled, children }: { back: Back | null; enabled: boolean; children: ReactNode }) {
  const { page, under, dim, underPath, dimStart } = useSwipeBack(back, enabled, (path) => path in SCREENS);
  return (
    // -mx-4/px-4 and -mt/pt (the shell's padding): the screens span the whole width and reach the
    // top, so the moving screen is the whole screen
    <div className="relative -mx-4 -mt-[max(1.5rem,var(--safe-top))] flex flex-1 flex-col">
      {underPath && (
        <div ref={under} aria-hidden inert className="pointer-events-none absolute inset-0 flex flex-col px-4 pt-[max(1.5rem,var(--safe-top))]">
          <UnderContext.Provider value={true}>{SCREENS[underPath]?.()}</UnderContext.Provider>
          <div ref={dim} className="absolute inset-0 bg-black" style={{ opacity: dimStart }} />
        </div>
      )}
      <div
        ref={page}
        className={
          "relative flex flex-1 flex-col px-4 pt-[max(1.5rem,var(--safe-top))] " +
          (underPath ? "bg-background shadow-[-0.5rem_0_1.5rem_rgb(0_0_0/0.35)]" : "")
        }
      >
        {children}
      </div>
    </div>
  );
}
