import { Navigate, Outlet } from "react-router";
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

/** Main screens: also need at least one room. The devices check comes later. */
export function RequireRoom() {
  const hasRoom = useAppStore((s) => s.rooms.length > 0);
  return hasRoom ? <Outlet /> : <Navigate to="/setup/room" replace />;
}
