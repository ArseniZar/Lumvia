import type { ReactNode } from "react";
import { ChevronRight, House, KeyRound, Lightbulb, Palette, RefreshCw, Vibrate, TriangleAlert } from "lucide-react";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Switch } from "@/components/Switch";
import { cn } from "@/lib/utils";
import type { SettingsPageId } from "./SettingsPages";
import { useOpenSettingsPage, useSettingsNav } from "../hooks/use-settings";
import { DeleteAllRow } from "./rows";
import { Card } from "../ui/layout";

/**
 * Phones: Settings like the iPhone Settings app (the user). Short grouped list in the narrow
 * content column; rows with an icon tile, label, value and › open pages (SettingsPages), the
 * switches act in place.
 */
export function SettingsList() {
  const open = useOpenSettingsPage(false);
  return (
    <div className="flex flex-1 flex-col gap-6 pt-6 [html.tg_&]:pt-0">
      <ScreenHeader title="Settings" />
      <div className="content-column flex flex-col gap-6">
        <SettingsNav onOpen={open} />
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
  const { tokenEnd, roomCount, roomsNeedAttention, deviceCount, phonePresets, setPhonePresets, vibration, setVibration, autoSync, setAutoSync } =
    useSettingsNav();

  return (
    <>
      <Card>
        <LinkRow
          icon={<KeyRound />}
          label="Bot token"
          value={tokenEnd}
          active={active === "token"}
          onClick={() => onOpen("token")}
          mono
        />
        <LinkRow
          icon={<House />}
          label="Rooms"
          value={
            roomsNeedAttention ? (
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

      {/* Presets and Vibration are phone options; Auto sync is for every screen */}
      <Card>
        {!wide && (
          <>
            <SwitchRow icon={<Palette />} label="Presets" checked={phonePresets} onChange={setPhonePresets} />
            <SwitchRow icon={<Vibrate />} label="Vibration" checked={vibration} onChange={setVibration} />
          </>
        )}
        <SwitchRow icon={<RefreshCw />} label="Auto sync" checked={autoSync} onChange={setAutoSync} />
      </Card>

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
}: {
  icon: ReactNode;
  label: string;
  checked: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <label className="flex h-13 cursor-pointer items-center gap-3 px-3 select-none">
      <IconTile>{icon}</IconTile>
      <span className="min-w-0 flex-1 truncate text-sm">{label}</span>
      <Switch checked={checked} onChange={onChange} aria-label={label} />
    </label>
  );
}
