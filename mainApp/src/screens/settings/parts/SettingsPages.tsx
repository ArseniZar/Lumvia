import type { ReactNode } from "react";
import { Plus } from "lucide-react";
import { BackButton } from "@/components/BackButton";
import { ScreenHeader } from "@/components/ScreenHeader";
import { useDevicesBody, useRoomsBody } from "../hooks/use-settings";
import { DeviceRow, FindDevicesRow, RoomRow, TokenRow } from "./rows";
import { ActionRow } from "../ui/ActionRow";
import { Card } from "../ui/layout";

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
    <div className="flex flex-1 flex-col gap-6 pt-6 [html.tg_&]:pt-0">
      <BackButton />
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
  const { rooms, addRoom } = useRoomsBody();
  return (
    <Card>
      {rooms.map(({ room, deviceCount }) => (
        <RoomRow key={room.id} room={room} deviceCount={deviceCount} />
      ))}
      <ActionRow icon={<Plus className="size-4" />} onClick={addRoom}>
        Add room
      </ActionRow>
    </Card>
  );
}

export function DevicesBody() {
  const groups = useDevicesBody();
  return (
    <div className="flex flex-col gap-4">
      {groups.map((group) => (
        <div key={group.id} className="flex flex-col gap-2">
          <p className="px-1 text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase lg:text-sm lg:font-normal lg:tracking-normal lg:normal-case">
            {group.name}
          </p>
          <Card>
            {group.devices.map((d) => (
              <DeviceRow key={d.id} device={d} />
            ))}
            <FindDevicesRow roomId={group.id} />
          </Card>
        </div>
      ))}
    </div>
  );
}
