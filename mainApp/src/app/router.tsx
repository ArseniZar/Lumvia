import { createHashRouter } from "react-router";
import { AppShell } from "@/app/AppShell";
import { OnlyBeforeWelcome, RequireBot, RequireRoom } from "@/app/guards";
import { ControlScreen } from "@/screens/control/ControlScreen";
import { TokenScreen } from "@/screens/onboarding/TokenScreen";
import { WelcomeScreen } from "@/screens/onboarding/WelcomeScreen";
import { EffectsScreen } from "@/screens/effects/EffectsScreen";
import { NotFoundScreen } from "@/screens/not-found/NotFoundScreen";
import { AddDevicesScreen } from "@/screens/rooms/AddDevicesScreen";
import { AddRoomScreen } from "@/screens/rooms/AddRoomScreen";
import { SettingsScreen } from "@/screens/settings/SettingsScreen";
import { navDirection, takeSkipTransition } from "@/lib/nav-transition";
import { rememberPath } from "@/app/back";

// Hash URLs (/Lumvia/#/settings): GitHub Pages has no SPA fallback, so a reload on a
// path URL would 404. Hash URLs also work inside Telegram's webview.
// A function, not a module constant: the router reads the URL hash when it's created, and main.tsx
// must first let telegram-web-app.js read its launch params from there (see mini-app.ts).
export function createAppRouter() {
  const router = createHashRouter([
    {
      element: <AppShell />,
      children: [
        // onboarding
        { element: <OnlyBeforeWelcome />, children: [{ path: "/welcome", element: <WelcomeScreen /> }] },
        { path: "/setup/token", element: <TokenScreen /> },
        {
          element: <RequireBot />,
          children: [
            { path: "/setup/room", element: <AddRoomScreen /> },
            {
              element: <RequireRoom />,
              children: [
                { path: "/setup/devices", element: <AddDevicesScreen /> },
                // main
                { path: "/", element: <ControlScreen /> },
                { path: "/effects", element: <EffectsScreen /> },
                { path: "/settings", element: <SettingsScreen /> },
                // phones: the Settings list's pages
                { path: "/settings/token", element: <SettingsScreen page="token" /> },
                { path: "/settings/rooms", element: <SettingsScreen page="rooms" /> },
                { path: "/settings/devices", element: <SettingsScreen page="devices" /> },
              ],
            },
          ],
        },
        { path: "*", element: <NotFoundScreen /> },
      ],
    },
  ]);

  // Sets the direction of the screen transition (see lib/nav-transition.ts) before React Router
  // starts it: this subscriber is added before RouterProvider's, so it runs first.
  // Redirects at start (guards) happen before the user did anything: no animation for them.
  let lastPath = router.state.location.pathname;
  rememberPath(lastPath);
  let interacted = false;
  for (const e of ["pointerdown", "keydown"])
    addEventListener(e, () => (interacted = true), { once: true, capture: true });
  router.subscribe((state) => {
    const path = state.location.pathname;
    if (path === lastPath && state.navigation.state !== "idle") return;
    document.documentElement.dataset.nav =
      interacted && !takeSkipTransition() ? navDirection(lastPath, path, state.historyAction === "POP") : "none";
    lastPath = path;
  });
  // after the navigation (history.state has the new index): remember which page each entry is
  router.subscribe((state) => state.navigation.state === "idle" && rememberPath(state.location.pathname));
  return router;
}
