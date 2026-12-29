import { LoaderCircle } from "lucide-react";
import { BackButton } from "@/components/BackButton";
import { HelpPopover } from "@/components/HelpPopover";
import { FIELD_FRAME, FIELD_INPUT, PasteButton } from "@/components/PasteButton";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useAddRoom } from "./hooks/use-add-room";

/** Add a room. The field, checks and navigation are in useAddRoom. */
export function AddRoomScreen() {
  const { value, change, submit, inputRef, error, checking } = useAddRoom();
  return (
    <form onSubmit={submit} className="flex flex-1 flex-col justify-center gap-6">
      <BackButton />
      <ScreenHeader title="Add a room" />

      <div className="content-column flex flex-col gap-2">
        <div className="flex items-center gap-1.5">
          <Label htmlFor="channel" className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">Channel</Label>
          <HelpPopover title="What is a room?">
            <p>A Telegram channel for your devices. Add your bot there as an admin who can post messages.</p>
            <p className="mt-2">
              Enter the channel link, @username or ID. For a private channel, copy a link to any post in it.
            </p>
          </HelpPopover>
        </div>
        {/* Paste while empty, like the token field */}
        {/* with text the Paste button goes: the wrapper's padding keeps the input (and iOS's
            selection, drawn to the input's own edge) inside the frame */}
        <div className={cn(FIELD_FRAME, value && "pr-4")}>
          <Input
            ref={inputRef}
            id="channel"
            value={value}
            onChange={(e) => change(e.target.value)}
            placeholder="t.me/… or @channel"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-invalid={!!error}
            aria-describedby={error ? "channel-error" : undefined}
            className={FIELD_INPUT}
          />
          {!value && <PasteButton onPaste={change} inputRef={inputRef} />}
        </div>
        {error && (
          <p id="channel-error" className="text-sm text-destructive animate-in">
            {error}
          </p>
        )}
      </div>

      <Button type="submit" size="cta" disabled={!value.trim() || checking}>
        {checking && <LoaderCircle className="animate-spin" />}
        {checking ? "Checking…" : "Continue"}
      </Button>
    </form>
  );
}
