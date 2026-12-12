import type { ReactNode } from "react";
import { Plus } from "lucide-react";
import { useNavigate } from "react-router";
import { BackButton, FROM_SETTINGS } from "@/components/BackButton";
import { ScreenHeader } from "@/components/ScreenHeader";
import { roomName, useAppStore } from "@/store/app-store";
import { Card, FindDevicesRow, DeviceRow, RoomRow, TokenRow } from "./parts";
import { VT } from "@/lib/nav-transition";

// The pages behind the Settings list. Phones: their own screen with Back (Telegram's own button
// inside Telegram), same narrow column as the list. Monitor: the body shows beside the list
// (SettingsSplit in SettingsScreen).

export type SettingsPageId = "token" | "rooms" | "devices";
export const PAGE_TITLES: Record<SettingsPageId, string> = { token: "Bot token", rooms: "Rooms", devices: "Devices" };

export function PhonePage({ page }: { page: SettingsPageId }) {
  return (
    <Page title={PAGE_TITLES[page]}>
      {page === "token" ? <TokenBody /> : page === "rooms" ? <RoomsBody /> : <DevicesBody />}
    </Page>
  );
}

function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col gap-6 pt-6">
      <BackButton fallback="/settings" />
      <ScreenHeader title={title} wordmark={false} />
      <div className="content-column flex flex-col gap-4">{children}</div>
    </div>
  );
}

export function TokenBody() {
  return (
    <Card>
      <TokenRow />
    </Card>
  );
}

export function RoomsBody() {
  const navigate = useNavigate();
  const rooms = useAppStore((s) => s.rooms);
  const devices = useAppStore((s) => s.devices);
  return (
    <Card>
      {rooms.map((room) => (
        <RoomRow key={room.id} room={room} deviceCount={devices.filter((d) => d.roomId === room.id).length} />
      ))}
      <button
        type="button"
        onClick={() => navigate("/setup/room", { ...VT, state: FROM_SETTINGS })}
        className="flex h-14 w-full items-center gap-3 px-4 text-sm text-muted-foreground transition-colors outline-none hover:text-foreground active:bg-muted focus-visible:bg-muted"
      >
        <Plus className="size-4" />
        Add room
      </button>
    </Card>
  );
}

export function DevicesBody() {
  const rooms = useAppStore((s) => s.rooms);
  const devices = useAppStore((s) => s.devices);
  return (
    <div className="flex flex-col gap-4">
      {rooms.map((room) => {
        const inRoom = devices.filter((d) => d.roomId === room.id);
        return (
          <div key={room.id} className="flex flex-col gap-2">
            <p className="px-1 text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase lg:text-sm lg:font-normal lg:tracking-normal lg:normal-case">
              {roomName(room)}
            </p>
            <Card>
              {inRoom.map((d) => (
                <DeviceRow key={d.id} device={d} />
              ))}
              <FindDevicesRow roomId={room.id} />
            </Card>
          </div>
        );
      })}
    </div>
  );
}
