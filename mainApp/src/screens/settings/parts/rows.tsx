import { ExternalLink, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { CopyButton } from "@/components/CopyButton";
import { DeviceIcon } from "@/components/DeviceIcon";
import { Button } from "@/components/ui/button";
import type { Device, Room } from "@/store/app-store";
import { useDeleteAll } from "../hooks/use-delete-all";
import { useDeviceRow } from "../hooks/use-device-row";
import { useFindDevices } from "../hooks/use-find-devices";
import { useRoomRow } from "../hooks/use-room-row";
import { useTokenRow } from "../hooks/use-token-row";
import { ActionRow } from "../ui/ActionRow";
import { NameRow, type NameRowProps } from "../ui/NameRow";
import { TokenRowView } from "../ui/TokenRowView";

// The Settings rows: each one only wires its hook (state + decisions) to a pure view.

type Rename = ReturnType<typeof useDeviceRow>["rename"];
const renameProps = (rename: Rename, placeholder: string, label: string, maxLength?: number): NameRowProps["rename"] => ({
  editing: rename.editing,
  draft: rename.draft,
  saving: rename.saving,
  placeholder,
  label,
  maxLength,
  onChange: rename.change,
  onSave: rename.save,
  onCancel: rename.cancel,
});

export function RoomRow({ room, deviceCount }: { room: Room; deviceCount: number }) {
  const row = useRoomRow(room, deviceCount);
  return (
    <NameRow
      name={row.name}
      sub={row.id}
      warning={row.warning}
      error={row.rename.error}
      rename={renameProps(row.rename, room.title, "Room name", 128)}
      actions={
        <>
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0 text-muted-foreground"
            aria-label={`Open ${row.name} in Telegram`}
            title="Open in Telegram"
            onClick={row.openInTelegram}
          >
            <ExternalLink />
          </Button>
          <CopyButton text={row.id} label="Copy room ID" />
        </>
      }
      menu={{
        label: `${row.name}: more`,
        open: row.menu.open,
        onOpenChange: row.menu.setOpen,
        items: [
          { icon: <Search />, label: "Find devices", onSelect: row.menu.findDevices },
          { icon: <Pencil />, label: "Rename", onSelect: row.menu.rename },
          { icon: <Trash2 />, label: "Remove", destructive: true, onSelect: row.menu.remove },
        ],
      }}
      confirm={{
        open: row.remove.confirmOpen,
        onOpenChange: row.remove.setConfirmOpen,
        title: `Remove ${row.name}?`,
        description: row.confirmText,
        onConfirm: row.remove.confirm,
      }}
      removing={row.remove.removing}
    />
  );
}

export function DeviceRow({ device }: { device: Device }) {
  const row = useDeviceRow(device);
  return (
    <NameRow
      leading={<DeviceIcon className="mr-2" />}
      name={row.name}
      sub={row.id}
      error={row.rename.error}
      rename={renameProps(row.rename, device.name, "Device name")}
      menu={{
        label: `${row.name}: more`,
        open: row.menu.open,
        onOpenChange: row.menu.setOpen,
        items: [
          { icon: <Pencil />, label: "Rename", onSelect: row.menu.rename },
          { icon: <Trash2 />, label: "Remove", destructive: true, onSelect: row.menu.remove },
        ],
      }}
      confirm={{
        open: row.remove.confirmOpen,
        onOpenChange: row.remove.setConfirmOpen,
        title: `Remove ${row.name}?`,
        description: "You can find it again with a scan.",
        onConfirm: row.remove.confirm,
      }}
      removing={row.remove.removing}
    />
  );
}

export function TokenRow() {
  const row = useTokenRow();
  return (
    <TokenRowView
      text={row.text}
      shown={row.shown}
      token={row.token}
      onToggleShown={row.toggleShown}
      menuOpen={row.menuOpen}
      onMenuOpenChange={row.setMenuOpen}
      onChangeToken={row.changeToken}
    />
  );
}

/** "+ Find devices" at the end of a room's device card (same look as "Add room"). */
export function FindDevicesRow({ roomId }: { roomId: number }) {
  const findDevices = useFindDevices();
  return (
    <ActionRow icon={<Plus className="size-4" />} onClick={() => findDevices(roomId)}>
      Find devices
    </ActionRow>
  );
}

/** Red "Delete all data" row with its confirmation. */
export function DeleteAllRow() {
  const del = useDeleteAll();
  return (
    <>
      <ActionRow destructive onClick={del.ask}>
        Delete all data
      </ActionRow>
      <ConfirmDialog
        open={del.confirmOpen}
        onOpenChange={del.setConfirmOpen}
        title="Delete all data?"
        description="Your bot token, rooms, devices and presets on this device. Telegram is not touched."
        action="Delete"
        onConfirm={del.confirm}
      />
    </>
  );
}
