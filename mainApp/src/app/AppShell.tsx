import { useEffect } from "react";
import { Outlet, useLocation, useNavigate } from "react-router";
import { NoticeBar } from "@/components/NoticeBar";
import { PhoneBackButton } from "@/components/BackButton";
import { TABS, TabBar } from "@/components/TabBar";
import { BotApiError, getMe } from "@/lib/telegram/bot-api";
import { useAppStore } from "@/store/app-store";
import { clearNotice, showNotice } from "@/store/notice-store";
import { isTelegramIOS, webApp } from "@/lib/telegram/mini-app";
import { LG, useMediaQuery } from "@/lib/use-media-query";
import { enterClass, nativeTransitions, VT } from "@/lib/nav-transition";
import { useBack, type Back } from "@/app/back";
import { SwipeBack } from "@/app/SwipeBack";

const isTab = (path: string) => TABS.some((t) => t.path === path);
/** On the monitor the Settings pages open beside the Settings list, so they are the tab too. */
const useIsTab = (path: string) => {
  const wide = useMediaQuery(LG);
  return isTab(path) || (wide && path.startsWith("/settings/"));
};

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

// Back inside Telegram (its native button and the iOS swipe): the screens that have a Back
// (`useBack`: setup steps, screens from Settings, the phone's Settings pages), and the Settings /
// Effects tabs, where it leads to Control like the home tab (the user: Close there was easy to hit
// by mistake). Only Control keeps Telegram's Close. In a browser the tabs have no Back (tab bar).
function useTelegramBack(): Back | null {
  const location = useLocation();
  const navigate = useNavigate();
  const tab = useIsTab(location.pathname);
  const back = useBack();
  if (!tab) return back;
  if (location.pathname === "/") {
    // the device picker (?pick) is a history entry: Back closes it, not Telegram's Close (the user)
    if (!new URLSearchParams(location.search).has("pick")) return null;
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    // target outside SwipeBack's SCREENS: no swipe gesture over the picker
    return { target: "?pick", go: () => (idx > 0 ? navigate(-1) : navigate("/", { replace: true })) };
  }
  return { target: "/", go: () => navigate("/", { ...VT, replace: true }) };
}

function useTelegramBackButton(back: Back | null) {
  const action = back?.go;
  useEffect(() => {
    if (!webApp) return;
    if (!action) {
      webApp.BackButton.hide();
      return;
    }
    webApp.BackButton.show();
    webApp.BackButton.onClick(action);
    return () => {
      webApp!.BackButton.offClick(action);
    };
  }, [action]);
}

// Once per start (and after the token changes): a token revoked in @BotFather would make the app
// fail silently (the user's TODO), so say so. Network errors are left to the panel's own notices.
function useTokenCheck() {
  const token = useAppStore((s) => s.bot?.token);
  useEffect(() => {
    if (!token) return;
    clearNotice("token");
    getMe(token).catch((err) => {
      if (err instanceof BotApiError && (err.code === 401 || err.code === 404))
        showNotice("token", { kind: "warn", text: "Bot token doesn't work · change it in Settings" });
    });
  }, [token]);
}
