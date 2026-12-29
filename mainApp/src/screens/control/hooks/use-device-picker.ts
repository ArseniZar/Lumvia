import { useEffect, useRef, useState } from "react";
import { vibrate } from "@/lib/haptics";
import { isTelegram } from "@/lib/telegram/mini-app";
import { type Device, type Room } from "@/store/app-store";
import { usePanelStore } from "@/store/panel-store";

export type DevicePickerProps = {
  closing: boolean;
  rooms: Room[];
  devices: Device[];
  selectedIds: string[];
  multiple: boolean;
  onMultipleChange: (on: boolean) => void;
  /** Single: the tapped device; the parent applies it and closes. */
  onDone: (ids: string[]) => void;
  /** Multiple: the picked devices (never empty), on every change. */
  onPick: (ids: string[]) => void;
  onClose: () => void;
};

/**
 * The device chooser: what is picked (in pick order, so leaving Multiple keeps the last one),
 * the fade in/out, Escape and a still page behind, and each tile's on/off (⏻ switches a device
 * without picking it).
 */
export function useDevicePicker(props: DevicePickerProps) {
  const { closing, rooms, devices, selectedIds, multiple, onMultipleChange, onDone, onPick, onClose } = props;
  // in the order they were picked: leaving Multiple keeps the last one
  const [picked, setPicked] = useState<string[]>(selectedIds);
  // starts hidden, shown a frame after mount so the fade-in transition runs
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    let id = requestAnimationFrame(() => (id = requestAnimationFrame(() => setEntered(true))));
    return () => cancelAnimationFrame(id);
  }, []);
  const visible = entered && !closing;

  // keep the page behind still while the chooser is open; Escape closes it
  useEffect(() => {
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !closing && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = before;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, closing]);

  const groups = rooms
    .map((room) => ({ room, devices: devices.filter((d) => d.roomId === room.id) }))
    .filter((g) => g.devices.length > 0);
  // in room order, so the first picked device (whose state the panel shows) is predictable
  const ordered = groups.flatMap((g) => g.devices).filter((d) => picked.includes(d.id));
  const allPicked = ordered.length === devices.length;

  // Multiple applies live, so every way of closing (X, blur, Escape, back) keeps the choice
  const pickedKey = ordered.map((d) => d.id).join(",");
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;
  useEffect(() => {
    if (multiple && !closing && pickedKey) onPickRef.current(pickedKey.split(","));
  }, [multiple, closing, pickedKey]);

  const tap = (id: string) => {
    if (closing) return;
    if (!multiple) {
      setPicked([id]); // lit while the chooser fades out
      return onDone([id]);
    }
    setPicked((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  };
  const toggleAll = () => setPicked(allPicked ? [] : devices.map((d) => d.id));
  const switchMode = (on: boolean) => {
    if (!on && picked.length > 1) {
      const last = picked.slice(-1);
      setPicked(last);
      onPick(last); // the effect only applies in Multiple
    }
    onMultipleChange(on);
  };


  const off = usePanelStore((s) => s.off);
  const setDevicesOn = usePanelStore((s) => s.setDevicesOn);
  const isOn = (id: string) => !off.includes(id);
  const togglePower = (id: string) => {
    vibrate(10);
    setDevicesOn([id], !isOn(id));
  };

  // Telegram: its native Back closes the picker, so no X there (the user)
  const showClose = !isTelegram;
  return { closing, visible, groups, picked, allPicked, multiple, tap, toggleAll, switchMode, onClose, showClose, isOn, togglePower };
}
