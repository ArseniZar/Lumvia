import { useNavigate } from "react-router";
import { FROM_SETTINGS } from "@/app/back";
import { VT } from "@/lib/nav-transition";
import { useAppStore } from "@/store/app-store";

/** Opens Find devices for a room (from Settings: Back, and Add returns here). The scan
 * screen hides the room's added devices while scanning, so only new ones show up. */
export function useFindDevices() {
  const navigate = useNavigate();
  const setCurrentRoom = useAppStore((s) => s.setCurrentRoom);
  return (roomId: number) => {
    setCurrentRoom(roomId);
    navigate("/setup/devices", { ...VT, state: FROM_SETTINGS });
  };
}
