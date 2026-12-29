import { useState } from "react";
import { UserError } from "@/lib/telegram/errors";
import { checkDeviceName } from "@/lib/protocol/device-messages";
import { renameDevice as renameOnDevice } from "@/lib/protocol/rename-device";
import { deviceName, useAppStore, type Device } from "@/store/app-store";
import { useRemove } from "./use-remove";
import { useRename } from "./use-rename";

/**
 * Everything a device row shows and does. Rename sends `rename` to the device; the app shows the
 * new name only once the device confirms it (the device is the source of truth, like a room's
 * channel title).
 */
export function useDeviceRow(device: Device) {
  const bot = useAppStore((s) => s.bot);
  const renameDevice = useAppStore((s) => s.renameDevice);
  const removeDevice = useAppStore((s) => s.removeDevice);
  const [menuOpen, setMenuOpen] = useState(false);
  const name = deviceName(device);

  const rename = useRename({
    current: name,
    submit: async (draft) => {
      const checked = checkDeviceName(draft);
      if ("error" in checked) throw new UserError(checked.error);
      if (!bot) return;
      const confirmed = await renameOnDevice(bot.token, device.roomId, device.id, checked.name);
      renameDevice(device.id, device.roomId, confirmed);
    },
  });
  const remove = useRemove(() => removeDevice(device.id, device.roomId));
  const fromMenu = (action: () => void) => () => {
    setMenuOpen(false);
    action();
  };

  return {
    name,
    id: device.id,
    rename,
    remove,
    menu: { open: menuOpen, setOpen: setMenuOpen, rename: fromMenu(rename.start), remove: fromMenu(remove.ask) },
  };
}
