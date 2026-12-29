import { CheckCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Props = {
  multiple: boolean;
  allPicked: boolean;
  showClose: boolean;
  onToggleAll: () => void;
  onSwitchMode: (on: boolean) => void;
  onClose: () => void;
};

/** The picker's top row: DEVICES (+ select all in Multiple), the Multiple switch, the close button. */
export function PickerHeader({ multiple, allPicked, showClose, onToggleAll, onSwitchMode, onClose }: Props) {
  return (
    <div className="pointer-events-auto flex h-9 shrink-0 items-center gap-1 animate-in">
      {/* select-all sits on the left, so the switch and the close button never move */}
      <div className="flex flex-1 items-center gap-1">
        <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">Devices</p>
        {multiple && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onToggleAll}
            aria-pressed={allPicked}
            aria-label={allPicked ? "Clear selection" : "Select all"}
            title={allPicked ? "Clear selection" : "Select all"}
            className={cn("text-muted-foreground animate-in", allPicked && "text-foreground")}
          >
            <CheckCheck />
          </Button>
        )}
      </div>
      <ModeSwitch multiple={multiple} onChange={onSwitchMode} />
      {/* Telegram: its native Back closes the picker, so no X there (the user) */}
      {showClose && (
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label="Close"
          className="ml-2 rounded-full text-muted-foreground ring-1 ring-border hover:text-foreground"
        >
          <X />
        </Button>
      )}
    </div>
  );
}

/** Single / Multiple: a small labelled switch. */
function ModeSwitch({ multiple, onChange }: { multiple: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 pr-1 text-sm text-muted-foreground select-none">
      Multiple
      <button
        type="button"
        role="switch"
        aria-checked={multiple}
        onClick={() => onChange(!multiple)}
        className={cn(
          "relative h-5 w-9 shrink-0 rounded-full ring-1 ring-border transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
          multiple ? "bg-foreground" : "bg-muted",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 left-0.5 size-4 rounded-full shadow-sm transition-[translate,background-color]",
            multiple ? "translate-x-4 bg-background" : "bg-muted-foreground",
          )}
        />
      </button>
    </label>
  );
}

