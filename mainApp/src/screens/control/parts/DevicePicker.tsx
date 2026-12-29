import { useDevicePicker, type DevicePickerProps } from "../hooks/use-device-picker";
import { DevicePickerView } from "../ui/DevicePickerView";

export { PICKER_FADE_MS } from "../ui/DevicePickerView";

/** The device chooser: its own state lives in useDevicePicker (it resets on every open). */
export function DevicePicker(props: DevicePickerProps) {
  return <DevicePickerView {...useDevicePicker(props)} />;
}
