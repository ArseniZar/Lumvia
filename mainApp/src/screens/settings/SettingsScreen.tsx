import { ScreenHeader } from "@/components/ScreenHeader";
import { LG, useMediaQuery } from "@/lib/use-media-query";
import { SettingsList, SettingsNav } from "./parts/SettingsList";
import { DevicesBody, PAGE_TITLES, PhonePage, RoomsBody, TokenBody, type SettingsPageId } from "./parts/SettingsPages";
import { useOpenSettingsPage } from "./hooks/use-settings";
import { useRoomCheck } from "./hooks/use-room-check";
import { SectionLabel } from "./ui/layout";

/**
 * Phones: an iPhone-Settings-like list (SettingsList), each page its own screen with Back.
 * Monitor (the user): like System Settings on a Mac, the list on the left and the open page on
 * the right, in the control panel's 48rem block. /settings opens Rooms there; switching pages
 * replaces the history entry.
 */
export function SettingsScreen({ page }: { page?: SettingsPageId }) {
  useRoomCheck();
  const wide = useMediaQuery(LG);
  if (wide) return <SettingsSplit page={page ?? "rooms"} />;
  return page ? <PhonePage page={page} /> : <SettingsList />;
}

function SettingsSplit({ page }: { page: SettingsPageId }) {
  const open = useOpenSettingsPage(true);
  return (
    <div className="flex flex-1 flex-col gap-6 pt-6 [html.tg_&]:pt-0">
      <ScreenHeader title="Settings" />
      <div className="grid w-[48rem] grid-cols-[17rem_1fr] items-start gap-10 self-center">
        <nav aria-label="Settings" className="flex flex-col gap-6">
          <SettingsNav active={page} onOpen={open} />
        </nav>
        <section className="flex min-w-0 flex-col gap-3">
          <SectionLabel>{PAGE_TITLES[page]}</SectionLabel>
          {page === "token" ? <TokenBody /> : page === "rooms" ? <RoomsBody /> : <DevicesBody />}
        </section>
      </div>
    </div>
  );
}
