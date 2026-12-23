import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Ellipsis, LoaderCircle, ExternalLink, Eye, EyeOff, KeyRound, Pencil, Plus, Search, Trash2, TriangleAlert } from "lucide-react";
import { useNavigate } from "react-router";
import { FROM_SETTINGS } from "@/components/BackButton";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { CopyButton } from "@/components/CopyButton";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DeviceIcon } from "@/components/DeviceIcon";
import { cn } from "@/lib/utils";
import { BotApiError, setChatTitle } from "@/lib/telegram/bot-api";
import { checkDeviceName } from "@/lib/protocol/device-messages";
import { renameDevice as renameOnDevice } from "@/lib/protocol/rename-device";
import { openTelegramLink } from "@/lib/telegram/mini-app";
import { deleteAllData, deviceName, roomLink, roomName, useAppStore, type Device, type Room } from "@/store/app-store";
import { VT } from "@/lib/nav-transition";

// Building blocks shared by the Settings screens: grouped cards (containers, 2xl) of rows
// (elements), the room and device rows, and Delete all data.

/** In-place rename (like the custom swatch's hex field): the name itself becomes editable,
 * same look as the text, no frame or highlight, only the caret. iOS zooms the page when an
 * input's font is under 16px, so the input is text-base (≥16px) scaled down to text-sm
 * (0.875) inside a text-sm-sized box. */
const NAME_INPUT =
  "absolute top-0 left-0 h-[calc(1.25rem/0.875)] w-[calc(100%/0.875)] origin-top-left scale-[0.875] truncate bg-transparent p-0 text-base leading-[calc(1.25rem/0.875)] font-medium caret-foreground outline-none placeholder:text-muted-foreground";

function focusAtEnd(el: HTMLInputElement | null) {
  if (!el) return;
  el.focus();
  el.setSelectionRange(el.value.length, el.value.length);
}

export function RoomRow({ room, deviceCount }: { room: Room; deviceCount: number }) {
  const bot = useAppStore((s) => s.bot);
  const updateRooms = useAppStore((s) => s.updateRooms);
  // Renaming changes the channel's title in Telegram; the app's name follows only if it worked.
  const [renameError, setRenameError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const removeRoom = useAppStore((s) => s.removeRoom);
  const [removing, removeSmoothly] = useSmoothRemove();
  const findDevices = useFindDevices();
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [confirm, setConfirm] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const name = roomName(room);

  useEffect(() => {
    if (editing) focusAtEnd(input.current);
  }, [editing]);

  const save = async () => {
    if (!editing || saving) return;
    const title = draft.trim();
    if (!title || title === room.title || !bot) {
      setEditing(false);
      return;
    }
    setSaving(true);
    try {
      await setChatTitle(bot.token, room.id, title);
      updateRooms({ [room.id]: { title } });
      setRenameError(null);
    } catch (err) {
      const rights = err instanceof BotApiError && /rights|admin|forbidden/i.test(err.message);
      setRenameError(
        rights
          ? "No right to rename. Allow “Change channel info”."
          : err instanceof Error
            ? err.message
            : "Couldn't rename. Try again.",
      );
    } finally {
      setSaving(false);
      setEditing(false);
    }
  };

  return (
    <Row removing={removing}>
      <div className="flex min-w-0 flex-1 flex-col">
        {editing ? (
          <div className="relative h-5">
            <input
              ref={input}
              maxLength={128}
              disabled={saving}
              aria-label="Room name"
              value={draft}
              placeholder={room.title}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") save();
                if (e.key === "Escape") setEditing(false);
              }}
              onBlur={save}
              enterKeyHint="done"
              autoComplete="off"
              spellCheck={false}
              className={NAME_INPUT}
            />
          </div>
        ) : (
          <span className="truncate text-sm font-medium">{name}</span>
        )}
        <span className="truncate font-mono text-xs text-muted-foreground">{room.id}</span>
        {room.noPost && (
          <span className="mt-1 flex items-start gap-1.5 text-xs text-amber-500">
            <TriangleAlert className="mt-px size-3.5 shrink-0" />
            Bot can't post here. Make it an admin.
          </span>
        )}
        {renameError && <span className="mt-1 text-xs text-destructive">{renameError}</span>}
      </div>
      {editing ? (
        <SaveButton onSave={save} saving={saving} />
      ) : (
        <>
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0 text-muted-foreground"
            aria-label={`Open ${name} in Telegram`}
            title="Open in Telegram"
            onClick={() => openTelegramLink(roomLink(room))}
          >
            <ExternalLink />
          </Button>
          <CopyButton text={String(room.id)} label="Copy room ID" />
          <Popover open={menu} onOpenChange={setMenu}>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0 text-muted-foreground"
                aria-label={`${name}: more`}
              >
                <Ellipsis />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              collisionPadding={16}
              className="w-40 gap-0 p-1"
              // focus goes to the name field, not back to this button (that blur would save at once)
              onCloseAutoFocus={(e) => e.preventDefault()}
            >
              <MenuItem
                  icon={<Search />}
                  onClick={() => {
                    setMenu(false);
                    findDevices(room.id);
                  }}
                >
                  Find devices
                </MenuItem>
                <MenuItem
                icon={<Pencil />}
                onClick={() => {
                  setMenu(false);
                  setRenameError(null);
                    setDraft(name);
                  setEditing(true);
                }}
              >
                Rename
              </MenuItem>
              <MenuItem
                icon={<Trash2 />}
                destructive
                onClick={() => {
                  setMenu(false);
                  setConfirm(true);
                }}
              >
                Remove
              </MenuItem>
            </PopoverContent>
          </Popover>
        </>
      )}
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={`Remove ${name}?`}
        description={
          deviceCount > 0
            ? `Its ${deviceCount === 1 ? "device" : `${deviceCount} devices`} will be removed from the app too. The channel stays.`
            : "The channel in Telegram stays."
        }
        onConfirm={() => removeSmoothly(() => removeRoom(room.id))}
      />
    </Row>
  );
}

/** Device row: name + MAC, ⋯ → Rename / Remove. Same pattern as the room rows. Rename sends
 * `rename` to the device; the app shows the new name only once the device confirms it. */
export function DeviceRow({ device }: { device: Device }) {
  const bot = useAppStore((s) => s.bot);
  const [renameError, setRenameError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const removeDevice = useAppStore((s) => s.removeDevice);
  const [removing, removeSmoothly] = useSmoothRemove();
  const renameDevice = useAppStore((s) => s.renameDevice);
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [confirm, setConfirm] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const name = deviceName(device);

  useEffect(() => {
    if (editing) focusAtEnd(input.current);
  }, [editing]);

  const save = async () => {
    if (!editing || saving) return;
    const checked = checkDeviceName(draft);
    // empty or unchanged: nothing to send
    if (!draft.trim() || ("name" in checked && checked.name === name) || !bot) {
      setEditing(false);
      return;
    }
    if ("error" in checked) {
      setRenameError(checked.error);
      setEditing(false);
      return;
    }
    setSaving(true);
    try {
      const confirmed = await renameOnDevice(bot.token, device.roomId, device.id, checked.name);
      renameDevice(device.id, device.roomId, confirmed);
      setRenameError(null);
    } catch (err) {
      setRenameError(err instanceof Error ? err.message : "Couldn't rename. Try again.");
    } finally {
      setSaving(false);
      setEditing(false);
    }
  };

  return (
    <Row removing={removing}>
      <DeviceIcon className="mr-2" />
      <div className="flex min-w-0 flex-1 flex-col">
        {editing ? (
          <div className="relative h-5">
            <input
              ref={input}
              aria-label="Device name"
              disabled={saving}
              value={draft}
              placeholder={device.name}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") save();
                if (e.key === "Escape") setEditing(false);
              }}
              onBlur={save}
              enterKeyHint="done"
              autoComplete="off"
              spellCheck={false}
              className={NAME_INPUT}
            />
          </div>
        ) : (
          <span className="truncate text-sm font-medium">{name}</span>
        )}
        <span className="truncate font-mono text-xs text-muted-foreground">{device.id}</span>
        {renameError && <span className="mt-1 text-xs text-destructive">{renameError}</span>}
      </div>
      {editing ? (
        <SaveButton onSave={save} saving={saving} />
      ) : (
        <>
          <Popover open={menu} onOpenChange={setMenu}>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0 text-muted-foreground"
                aria-label={`${name}: more`}
              >
                <Ellipsis />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              collisionPadding={16}
              className="w-40 gap-0 p-1"
              onCloseAutoFocus={(e) => e.preventDefault()}
            >
              <MenuItem
                icon={<Pencil />}
                onClick={() => {
                  setMenu(false);
                  setRenameError(null);
                  setDraft(name);
                  setEditing(true);
                }}
              >
                Rename
              </MenuItem>
              <MenuItem
                icon={<Trash2 />}
                destructive
                onClick={() => {
                  setMenu(false);
                  setConfirm(true);
                }}
              >
                Remove
              </MenuItem>
            </PopoverContent>
          </Popover>
        </>
      )}
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={`Remove ${name}?`}
        description="You can find it again with a scan."
        onConfirm={() => removeSmoothly(() => removeDevice(device.id, device.roomId))}
      />
    </Row>
  );
}

/** ✓ shown instead of the row's actions while renaming. pointerdown keeps the focus in the
 * field, so the tap saves once here and not first via blur. */
function SaveButton({ onSave, saving = false }: { onSave: () => void; saving?: boolean }) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className="shrink-0"
      aria-label={saving ? "Saving name" : "Save name"}
      disabled={saving}
      onPointerDown={(e) => e.preventDefault()}
      onClick={onSave}
    >
      {saving ? <LoaderCircle className="animate-spin" /> : <Check />}
    </Button>
  );
}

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

/** "+ Find devices" at the end of a room's device card (same look as "Add room"). */
export function FindDevicesRow({ roomId }: { roomId: number }) {
  const findDevices = useFindDevices();
  return (
    <button
      type="button"
      onClick={() => findDevices(roomId)}
      className="flex h-14 w-full items-center gap-3 px-4 text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:bg-muted active:bg-muted"
    >
      <Plus className="size-4" />
      Find devices
    </button>
  );
}

export function Section({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <SectionLabel>{label}</SectionLabel>
      <Card>{children}</Card>
    </section>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <h2 className="px-1 text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">{children}</h2>;
}

export function Card({ children }: { children: ReactNode }) {
  return (
    <div className="divide-y divide-border overflow-hidden rounded-2xl bg-card ring-1 ring-border">{children}</div>
  );
}

/** `removing`: the row fades and folds up (its height to 0) before it leaves the list, so the rows
 * under it slide up instead of jumping (the user: removal was abrupt). */
export function Row({ children, removing = false }: { children: ReactNode; removing?: boolean }) {
  return (
    <div
      style={{ transitionDuration: `${REMOVE_MS}ms` }}
      className={cn(
        "grid grid-rows-[1fr] transition-[grid-template-rows,opacity] ease-in-out motion-reduce:transition-none",
        removing && "pointer-events-none grid-rows-[0fr] opacity-0",
      )}
    >
      <div className="min-h-0 overflow-hidden">
        <div className="flex min-h-14 items-center gap-1 py-2 pr-2 pl-4">{children}</div>
      </div>
    </div>
  );
}

const REMOVE_MS = 240;
/** Waits for the confirm dialog to fade out (160 ms), folds the row up, then removes it. */
const DIALOG_OUT_MS = 140;

function useSmoothRemove(): [boolean, (remove: () => void) => void] {
  const [removing, setRemoving] = useState(false);
  const start = (remove: () => void) => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return remove();
    setTimeout(() => setRemoving(true), DIALOG_OUT_MS);
    setTimeout(remove, DIALOG_OUT_MS + REMOVE_MS);
  };
  return [removing, start];
}

export function MenuItem({
  icon,
  destructive,
  onClick,
  children,
}: {
  icon: ReactNode;
  destructive?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex h-10 items-center gap-2.5 rounded-xl px-3 text-sm outline-none hover:bg-muted focus-visible:bg-muted [&_svg]:size-4",
        destructive ? "text-destructive" : "[&_svg]:text-muted-foreground",
      )}
    >
      {icon}
      {children}
    </button>
  );
}

/** Red "Delete all data" row with its confirmation. */
export function DeleteAllRow() {
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setConfirm(true)}
        className="flex h-14 w-full items-center px-4 text-sm text-destructive outline-none focus-visible:bg-muted"
      >
        Delete all data
      </button>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Delete all data?"
        description="Your bot token, rooms, devices and presets on this device. Telegram is not touched."
        action="Delete"
        onConfirm={deleteAllData}
      />
    </>
  );
}

/** Token row: hidden token, copy, and ⋯ → Change token (same pattern as the room rows, the user). */
export function TokenRow() {
  const navigate = useNavigate();
  const token = useAppStore((s) => s.bot!.token);
  const [menu, setMenu] = useState(false);
  // the eye shows the whole token (the user); it wraps instead of being cut off
  const [shown, setShown] = useState(false);
  return (
    <Row>
      <span
        className={cn("min-w-0 flex-1 font-mono text-sm", shown ? "break-all" : "truncate tracking-wider")}
        aria-label={shown ? "Bot token" : "Bot token, hidden"}
      >
        {shown ? token : maskToken(token)}
      </span>
      <Button
        variant="ghost"
        size="icon"
        className="shrink-0 text-muted-foreground"
        onClick={() => setShown((v) => !v)}
        aria-label={shown ? "Hide token" : "Show token"}
        aria-pressed={shown}
        title={shown ? "Hide token" : "Show token"}
      >
        {shown ? <EyeOff /> : <Eye />}
      </Button>
      <CopyButton text={token} label="Copy token" />
      <Popover open={menu} onOpenChange={setMenu}>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon" className="shrink-0 text-muted-foreground" aria-label="Bot token: more">
            <Ellipsis />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" collisionPadding={16} className="w-44 gap-0 p-1">
          <MenuItem
            icon={<KeyRound />}
            onClick={() => {
              setMenu(false);
              navigate("/setup/token", { ...VT, state: FROM_SETTINGS });
            }}
          >
            Change token
          </MenuItem>
        </PopoverContent>
      </Popover>
    </Row>
  );
}

/** The token as shown in Settings: hidden, last 4 characters visible. */
export const maskToken = (token: string) => `••••••••${token.slice(-4)}`;
