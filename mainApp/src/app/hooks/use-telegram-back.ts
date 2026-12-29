import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router";
import { useBack, type Back } from "@/app/back";
import { webApp } from "@/lib/telegram/mini-app";
import { TAB_ORDER, VT } from "@/lib/nav-transition";
import { LG, useMediaQuery } from "@/lib/use-media-query";

/** A tab route. On the monitor the Settings pages open beside the Settings list, so they are the tab too. */
export function useIsTab(path: string) {
  const wide = useMediaQuery(LG);
  return TAB_ORDER.includes(path) || (wide && path.startsWith("/settings/"));
}

// Back inside Telegram (its native button and the iOS swipe): the screens that have a Back
// (`useBack`: setup steps, screens from Settings, the phone's Settings pages), and the Settings /
// Effects tabs, where it leads to Control like the home tab (the user: Close there was easy to hit
// by mistake). Only Control keeps Telegram's Close. In a browser the tabs have no Back (tab bar).
export function useTelegramBack(): Back | null {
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

/** Shows Telegram's native BackButton for `back`, hides it without one. */
export function useTelegramBackButton(back: Back | null) {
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

