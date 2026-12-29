import type { ReactNode } from "react";
import { Check, Ellipsis, LoaderCircle, TriangleAlert } from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { MenuItem, Row } from "./layout";

/** In-place rename (like the custom swatch's hex field): the name itself becomes editable,
 * same look as the text, no frame or highlight, only the caret. iOS zooms the page when an
 * input's font is under 16px, so the input is text-base (≥16px) scaled down to text-sm
 * (0.875) inside a text-sm-sized box. */
const NAME_INPUT =
  "absolute top-0 left-0 h-[calc(1.25rem/0.875)] w-[calc(100%/0.875)] origin-top-left scale-[0.875] truncate bg-transparent p-0 text-base leading-[calc(1.25rem/0.875)] font-medium caret-foreground outline-none placeholder:text-muted-foreground";

export type MenuEntry = { icon: ReactNode; label: string; destructive?: boolean; onSelect: () => void };

export type NameRowProps = {
  /** Shown before the name (the device mark). */
  leading?: ReactNode;
  name: string;
  /** Small mono line under the name (MAC, room id). */
  sub: string;
  /** Amber note under the name (e.g. the bot can't post). */
  warning?: string | null;
  /** Red line under the name (rename failed). */
  error?: string | null;
  rename: {
    editing: boolean;
    draft: string;
    saving: boolean;
    placeholder: string;
    label: string;
    maxLength?: number;
    onChange: (value: string) => void;
    onSave: () => void;
    onCancel: () => void;
  };
  /** Buttons before ⋯ (open in Telegram, copy); hidden while renaming. */
  actions?: ReactNode;
  menu: { label: string; open: boolean; onOpenChange: (open: boolean) => void; items: MenuEntry[] };
  confirm: { open: boolean; onOpenChange: (open: boolean) => void; title: string; description: string; onConfirm: () => void };
  removing: boolean;
};

/** A room or device row: name + small line, ⋯ menu, rename in place, remove with a confirm.
 * Pure view: every state and every decision comes from its hook. */
export function NameRow({ leading, name, sub, warning, error, rename, actions, menu, confirm, removing }: NameRowProps) {
  return (
    <Row removing={removing}>
      {leading}
      <div className="flex min-w-0 flex-1 flex-col">
        {rename.editing ? (
          <div className="relative h-5">
            <input
              autoFocus
              // caret at the end, not everything selected
              onFocus={(e) => e.currentTarget.setSelectionRange(e.currentTarget.value.length, e.currentTarget.value.length)}
              maxLength={rename.maxLength}
              disabled={rename.saving}
              aria-label={rename.label}
              value={rename.draft}
              placeholder={rename.placeholder}
              onChange={(e) => rename.onChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") rename.onSave();
                if (e.key === "Escape") rename.onCancel();
              }}
              onBlur={rename.onSave}
              enterKeyHint="done"
              autoComplete="off"
              spellCheck={false}
              className={NAME_INPUT}
            />
          </div>
        ) : (
          <span className="truncate text-sm font-medium">{name}</span>
        )}
        <span className="truncate font-mono text-xs text-muted-foreground">{sub}</span>
        {warning && (
          <span className="mt-1 flex items-start gap-1.5 text-xs text-amber-500">
            <TriangleAlert className="mt-px size-3.5 shrink-0" />
            {warning}
          </span>
        )}
        {error && <span className="mt-1 text-xs text-destructive">{error}</span>}
      </div>
      {rename.editing ? (
        <SaveButton onSave={rename.onSave} saving={rename.saving} />
      ) : (
        <>
          {actions}
          <Popover open={menu.open} onOpenChange={menu.onOpenChange}>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon" className="shrink-0 text-muted-foreground" aria-label={menu.label}>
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
              {menu.items.map((item) => (
                <MenuItem key={item.label} icon={item.icon} destructive={item.destructive} onClick={item.onSelect}>
                  {item.label}
                </MenuItem>
              ))}
            </PopoverContent>
          </Popover>
        </>
      )}
      <ConfirmDialog {...confirm} />
    </Row>
  );
}

/** ✓ shown instead of the row's actions while renaming. pointerdown keeps the focus in the
 * field, so the tap saves once here and not first via blur. */
function SaveButton({ onSave, saving }: { onSave: () => void; saving: boolean }) {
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
