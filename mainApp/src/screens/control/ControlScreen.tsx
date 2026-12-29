import { RefreshCw } from "lucide-react";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Button } from "@/components/ui/button";
import { PHONE_WHEEL_W, PHONE_WHEEL_W_NO_PRESETS } from "@/lib/layout";
import { cn } from "@/lib/utils";
import { BrightnessSlider } from "./ui/BrightnessSlider";
import { ColorWheel } from "./ui/ColorWheel";
import { CustomSwatch } from "./ui/CustomSwatch";
import { DevicePicker } from "./parts/DevicePicker";
import { PowerButton } from "./ui/PowerButton";
import { PresetRow } from "./ui/PresetRow";
import { useControlPanel } from "./hooks/use-control-panel";

/** The control panel. Every state and decision is in useControlPanel; this assembles the page
 * from the ui/ pieces. */
export function ControlScreen() {
  const p = useControlPanel();
  const dimmed = cn("transition-opacity duration-200", !p.on && "opacity-40");
  if (!p.hasDevice) {
    return (
      <div className="flex flex-1 flex-col justify-center gap-6">
        <ScreenHeader title="No devices yet" />
        <Button size="cta" onClick={p.findDevices}>
          Find devices
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col justify-center gap-6">
      <ScreenHeader
        wordmark={false}
        className="select-none"
        // the stage light takes the light's color while it's on
        glow={p.on ? p.hex : null}
        title={
          <button
            type="button"
            onClick={p.picker.open}
            aria-haspopup="dialog"
            // plain text, no button look (the user's choice); only a dim on press
            // invisible padding widens the tap area; -my-2 keeps the layout as plain text
            className="-my-2 inline-flex max-w-full items-center rounded-xl px-6 py-2 transition-opacity outline-none hover:opacity-80 focus-visible:ring-3 focus-visible:ring-ring/50 active:opacity-60"
          >
            <span className="truncate">{p.title}</span>
          </button>
        }
        subtitle={
          <span className="relative inline-flex max-w-full">
            {p.several ? (
              <span className="line-clamp-2 max-lg:text-xs">{p.subtitle}</span>
            ) : (
              p.subtitle && <span className="block truncate max-lg:text-xs">{p.subtitle}</span>
            )}
            {/* Auto sync off: sync by hand. Hangs right of the subtitle, so the text stays centered. */}
            {!p.autoSync && (
              <button
                type="button"
                onClick={p.syncNow}
                disabled={p.syncing}
                aria-label="Sync now"
                title="Sync now"
                className="absolute top-1/2 left-full ml-1 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:text-foreground"
              >
                <RefreshCw className={cn("size-3.5", p.syncing && "animate-spin")} />
              </button>
            )}
          </span>
        }
      />

      {/* Phones: one column. From lg the panel breaks out of the shell's narrow column into two:
          wheel + brightness on the left, custom + square presets (2×2) on the right (a phone
          column blown up on a monitor looked empty). */}
      <div className="content-column flex flex-col items-center gap-6 lg:w-[48rem] lg:max-w-none lg:flex-row lg:justify-center lg:gap-16">
        {/* data-nav-left: the desktop menu sits left of the wheel (see TabBar) */}
        <div data-nav-left className={cn("flex w-full max-w-72 flex-col items-center gap-6 lg:max-w-96 lg:gap-8", dimmed)}>
          <ColorWheel
            hsv={p.hsv}
            onChange={p.fromWheel}
            className={cn(p.phonePresets ? PHONE_WHEEL_W : PHONE_WHEEL_W_NO_PRESETS, "lg:w-full")}
          />
          <BrightnessSlider hsv={p.hsv} onChange={p.fromWheel} className="w-full" />
        </div>
        <div className="flex w-full max-w-72 flex-col items-center gap-8 lg:max-w-60 lg:gap-10">
        {/* the desktop menu takes its size from this block (see TabBar) */}
        <div data-nav-anchor className="w-full">
        <PresetRow
          hideOnPhone={!p.phonePresets}
          className={cn("w-full", dimmed)}
          presets={p.presets}
          selected={p.selectedPreset}
          onPick={p.pickPreset}
          onSave={p.savePreset}
          popped={p.popped}
        >
          <CustomSwatch
            // phones: first (above the presets); from lg: last, below them
            className="col-span-full -order-1 lg:order-none lg:mt-2"
            hex={p.custom.hex}
            textColor={p.custom.textColor}
            selected={p.custom.selected}
            edit={p.custom.edit}
          />
        </PresetRow>
        </div>
        <PowerButton
          on={p.on}
          hex={p.hex}
          iconColor={p.iconColor}
          onToggle={p.toggle}
          // phones: the power button is the tab bar's middle button
          className="max-lg:hidden"
        />
        </div>
      </div>


      {p.picker.mounted && (
        <DevicePicker
          closing={p.picker.closing}
          rooms={p.picker.rooms}
          devices={p.picker.devices}
          selectedIds={p.picker.selectedIds}
          multiple={p.picker.multiple}
          onMultipleChange={p.picker.setMultiple}
          onDone={p.picker.done}
          onPick={p.picker.pick}
          onClose={p.picker.close}
        />
      )}
    </div>
  );
}
