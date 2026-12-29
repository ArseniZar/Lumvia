import { Outlet, useLocation } from "react-router";
import { NoticeBar } from "@/components/NoticeBar";
import { PhoneBackButton } from "@/components/BackButton";
import { TabBar } from "@/components/TabBar";
import { isTelegramIOS } from "@/lib/telegram/mini-app";
import { enterClass, nativeTransitions } from "@/lib/nav-transition";
import { SwipeBack } from "@/app/SwipeBack";
import { useIsTab, useTelegramBack, useTelegramBackButton } from "@/app/hooks/use-telegram-back";
import { useTokenCheck } from "@/app/hooks/use-token-check";

// Phone-style column for every screen. On large screens the whole UI grows with the
// root font size (see html in globals.css) instead of switching to another layout.
export function AppShell() {
  const back = useTelegramBack();
  useTelegramBackButton(back);
  useTokenCheck();
  const { pathname } = useLocation();
  const tab = useIsTab(pathname);
  return (
    <div className="relative mx-auto flex min-h-[var(--app-h,100dvh)] w-full max-w-md flex-col px-4 pt-[max(1.5rem,var(--safe-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <SwipeBack back={back} enabled={isTelegramIOS}>
        {nativeTransitions ? (
          <Outlet />
        ) : (
          // iOS fallback for the screen transitions: a new wrapper per screen, animated in on mount
          <div key={pathname} className={`flex flex-1 flex-col ${enterClass()}`}>
            <Outlet />
          </div>
        )}
      </SwipeBack>
      {tab && <TabBar />}
      <PhoneBackButton />
      <NoticeBar />
    </div>
  );
}
