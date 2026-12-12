import type { ReactNode } from "react";
import { ChevronRight, House, KeyRound, Lightbulb, Palette, Vibrate, TriangleAlert } from "lucide-react";
import { useNavigate } from "react-router";
import { HelpPopover } from "@/components/HelpPopover";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Switch } from "@/components/Switch";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";
import type { SettingsPageId } from "./SettingsPages";
import { Card, DeleteAllRow, maskToken } from "./parts";
import { VT } from "@/lib/nav-transition";

/**
 * Phones: Settings like the iPhone Settings app (the user). Short grouped list in the narrow
 * content column; rows with an icon tile, label, value and › open pages (SettingsPages), the
 * switches act in place.
 */
export function SettingsList() {
  const navigate = useNavigate();
  return (
    <div className="flex flex-1 flex-col gap-6 pt-6">
      <ScreenHeader title="Settings" />
      <div className="content-column flex flex-col gap-6">
        <SettingsNav onOpen={(page) => navigate(`/settings/${page}`, VT)} />
      </div>
    </div>
  );
}

/**
 * The list's cards. Monitor (`active` given): the left column of Settings, the open page's row
 * is highlighted and there is no ›; the switches are left out (Presets is a phone layout
 * option, and computers don't vibrate).
 */
export function SettingsNav({ active, onOpen }: { active?: SettingsPageId; onOpen: (page: SettingsPageId) => void }) {
  const wide = active !== undefined;
  const token = useAppStore((s) => s.bot!.token);
  const roomCount = useAppStore((s) => s.rooms.length);
  const noPost = useAppStore((s) => s.rooms.some((r) => r.noPost));
  const deviceCount = useAppStore((s) => s.devices.length);
  const phonePresets = useAppStore((s) => s.phonePresets);
  const setPhonePresets = useAppStore((s) => s.setPhonePresets);
  const vibration = useAppStore((s) => s.vibration);
  const setVibration = useAppStore((s) => s.setVibration);

  return (
    <>
      <Card>
        <LinkRow
          icon={<KeyRound />}
          label="Bot token"
          value={maskToken(token).slice(-6)}
          active={active === "token"}
          onClick={() => onOpen("token")}
          mono
        />
        <LinkRow
          icon={<House />}
          label="Rooms"
          value={
            noPost ? (
              <span className="flex items-center gap-2">
                <TriangleAlert className="size-4 text-amber-500" aria-label="Some rooms need attention" />
                {roomCount}
              </span>
            ) : (
              roomCount
            )
          }
          active={active === "rooms"}
          onClick={() => onOpen("rooms")}
        />
        <LinkRow
          icon={<Lightbulb />}
          label="Devices"
          value={deviceCount}
          active={active === "devices"}
          onClick={() => onOpen("devices")}
        />
      </Card>

      {!wide && (
        <Card>
          <SwitchRow icon={<Palette />} label="Presets" checked={phonePresets} onChange={setPhonePresets} />
          <SwitchRow
            icon={<Vibrate />}
            label="Vibration"
            checked={vibration}
            onChange={setVibration}
            help={
              <HelpPopover title="Where vibration works" compact>
                <p>
                  Works in Telegram and Android browsers.
                  <br />
                  Not in iPhone browsers.
                </p>
              </HelpPopover>
            }
          />
        </Card>
      )}

      <Card>
        <DeleteAllRow />
      </Card>
    </>
  );
}

function IconTile({ children }: { children: ReactNode }) {
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground [&_svg]:size-4">
      {children}
    </span>
  );
}

function LinkRow({
  icon,
  label,
  value,
  mono,
  active,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  mono?: boolean;
  /** Monitor: true/false = this row's page is / isn't the open one (no ›); undefined on phones. */
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-13 w-full items-center gap-3 pr-3 pl-3 text-left transition-colors outline-none active:bg-muted focus-visible:bg-muted",
        active === false && "hover:bg-foreground/5",
        active && "bg-foreground/10",
      )}
    >
      <IconTile>{icon}</IconTile>
      <span className="min-w-0 flex-1 truncate text-sm">{label}</span>
      <span className={mono ? "font-mono text-sm text-muted-foreground" : "text-sm text-muted-foreground"}>
        {value}
      </span>
      {active === undefined && <ChevronRight className="size-4 shrink-0 text-muted-foreground" />}
    </button>
  );
}

function SwitchRow({
  icon,
  label,
  checked,
  onChange,
  help,
}: {
  icon: ReactNode;
  label: string;
  checked: boolean;
  onChange: (on: boolean) => void;
  /** (?) after the label; a button inside the label doesn't toggle the switch. */
  help?: ReactNode;
}) {
  return (
    <label className="flex h-13 cursor-pointer items-center gap-3 px-3 select-none">
      <IconTile>{icon}</IconTile>
      <span className="flex min-w-0 flex-1 items-center gap-1">
        <span className="truncate text-sm">{label}</span>
        {help}
      </span>
      <Switch checked={checked} onChange={onChange} aria-label={label} />
    </label>
  );
}
