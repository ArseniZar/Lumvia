import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { isFromSettings } from "@/app/back";
import { VT } from "@/lib/nav-transition";
import { roomName, useAppStore } from "@/store/app-store";
import { usePanelStore } from "@/store/panel-store";
import { useDeviceScan, type FoundDevice } from "./use-device-scan";

/** Collapsed phone list: 2 rows (h-16) + the bar (h-10). */
export const COLLAPSED = "10.5rem";

/** On a phone, once this many answer, the last one gives way to a "Show more" bar (h-10, like the
 *  panel's top bar). So a collapsed list never shows more than 2 rows (h-16) + that bar: h-[10.5rem].
 *  From sm the list reserves 4 rows (sm:h-64) and scrolls. */
export const PHONE_ROWS = 3;

/** The room to scan (the current one) and the bot's token; null without one (→ Add room). */
export function useScanRoom() {
  const token = useAppStore((s) => s.bot?.token);
  const room = useAppStore((s) => s.rooms.find((r) => r.id === s.currentRoomId));
  return room && token ? { token, roomId: room.id, roomTitle: roomName(room) } : null;
}

/**
 * Find devices: the scan, which found devices are new or already added, what the user picked,
 * and Add. Nothing is picked by default (the user: people pressed Add and got every device).
 * From Settings (Add room → here): Add returns to Settings; first setup: Add goes to Control.
 */
export function useAddDevices(token: string, roomId: number) {
  const navigate = useNavigate();
  const fromSettings = isFromSettings(useLocation().state);
  const addDevices = useAppStore((s) => s.addDevices);
  const known = useAppStore((s) => s.devices.filter((d) => d.roomId === roomId).map((d) => d.id).join());
  const scan = useDeviceScan(token, roomId);
  const setDevicesOn = usePanelStore((s) => s.setDevicesOn);
  const [picked, setPicked] = useState<Set<string>>(new Set());

  const isKnown = (d: FoundDevice) => known.split(",").includes(d.id);
  const selectable = scan.found.filter((d) => !isKnown(d));
  // Already added ones show as soon as they answer, always after the new ones (the user)
  const ordered = [...selectable, ...scan.found.filter(isKnown)];
  const selected = selectable.filter((d) => picked.has(d.id));
  const allPicked = selectable.length > 0 && selected.length === selectable.length;

  const toggle = (id: string) =>
    setPicked((set) => {
      const next = new Set(set);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const toggleAll = () => setPicked(allPicked ? new Set() : new Set(selectable.map((d) => d.id)));

  const add = () => {
    addDevices(selected.map((d) => ({ ...d, roomId })));
    // a new device counts as on until the first sync (no `state` during the scan, saves a message)
    setDevicesOn(selected.map((d) => d.id), true);
    if (fromSettings) navigate(-1);
    else navigate("/", { ...VT, replace: true });
  };

  return {
    ...scan,
    scanning: scan.status === "scanning",
    ordered,
    selectable,
    selected,
    allPicked,
    isKnown,
    picked,
    toggle,
    toggleAll,
    add,
  };
}

/**
 * The device list's size. Phones: a collapsed list (2 rows + "Show more") that opens to its full
 * height, animated (then "auto", so devices found while open still fit; hidden rows come back
 * before opening and go away after closing; reduced motion skips it). From sm the list scrolls
 * inside, and while more rows are below its bottom edge fades out (`moreBelow`).
 */
export function useExpandableList(count: number) {
  const [expanded, setExpanded] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const [listHeight, setListHeight] = useState(COLLAPSED);
  const [showAll, setShowAll] = useState(false);
  const [moreBelow, setMoreBelow] = useState(false);
  const noMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  const open = () => {
    setExpanded(true);
    setShowAll(true);
    if (noMotion()) return setListHeight("auto");
    // after React has rendered the hidden rows: grow to their full height
    requestAnimationFrame(() => listRef.current && setListHeight(`${listRef.current.scrollHeight}px`));
  };
  const close = () => {
    setExpanded(false);
    if (noMotion()) {
      setShowAll(false);
      return setListHeight(COLLAPSED);
    }
    // from "auto" a transition can't start: pin the current height first, shrink on the next frame
    if (listRef.current) setListHeight(`${listRef.current.offsetHeight}px`);
    requestAnimationFrame(() => requestAnimationFrame(() => setListHeight(COLLAPSED)));
  };
  const settled = () => {
    if (expanded) setListHeight("auto");
    else setShowAll(false);
  };
  const checkMore = () => {
    const el = listRef.current;
    if (el) setMoreBelow(el.scrollTop + el.clientHeight < el.scrollHeight - 1);
  };
  useEffect(checkMore, [count]);

  const long = count >= PHONE_ROWS;
  return { listRef, listHeight, expanded, open, close, settled, checkMore, moreBelow, long, collapsed: long && !showAll };
}
