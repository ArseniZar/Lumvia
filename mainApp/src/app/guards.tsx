import { Navigate, Outlet, useLocation } from "react-router";
import { useAppStore } from "@/store/app-store";

/** Welcome is shown once. After Start it redirects to the app. */
export function OnlyBeforeWelcome() {
  const welcomeSeen = useAppStore((s) => s.welcomeSeen);
  return welcomeSeen ? <Navigate to="/" replace /> : <Outlet />;
}

/** Setup screens after the token: need Start pressed and a bot. */
export function RequireBot() {
  const welcomeSeen = useAppStore((s) => s.welcomeSeen);
  const bot = useAppStore((s) => s.bot);
  if (!welcomeSeen) return <Navigate to="/welcome" replace />;
  if (!bot) return <Navigate to="/setup/token" replace />;
  return <Outlet />;
}

/** Main screens: also need at least one room. During the first setup (no devices added yet) the
 *  app reopens on the device search, the step the user stopped at. */
export function RequireRoom() {
  const hasRoom = useAppStore((s) => s.rooms.length > 0);
  const searching = useAppStore((s) => !s.setupDone && s.devices.length === 0);
  const { pathname } = useLocation();
  if (!hasRoom) return <Navigate to="/setup/room" replace />;
  if (searching && pathname !== "/setup/devices") return <Navigate to="/setup/devices" replace />;
  return <Outlet />;
}
