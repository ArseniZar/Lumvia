import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { BackButton } from "@/components/BackButton";
import { HelpPopover } from "@/components/HelpPopover";
import { FIELD_FRAME, FIELD_INPUT, PasteButton } from "@/components/PasteButton";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { openTelegramLink } from "@/lib/telegram/mini-app";
import { cn } from "@/lib/utils";
import { useTokenForm } from "./hooks/use-token-form";

/** The token screen. All state and checks are in useTokenForm. */
export function TokenScreen() {
  const { title, token, visible, toggleVisible, change, submit, inputRef, error, checking, cantPost, cantPostHint, submitLabel } = useTokenForm();
  return (
    <form onSubmit={submit} className="flex flex-1 flex-col justify-center gap-6">
      <BackButton />
      <ScreenHeader title={title} />

      <div className="content-column flex flex-col gap-2">
        <div className="flex items-center gap-1.5">
          <Label htmlFor="token" className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">Bot token</Label>
          <HelpPopover title="What is a bot token?">
            <p>The key to your own Telegram bot. Lumvia uses it to reach your rooms. It stays on this device.</p>
            <ol className="mt-3 flex list-decimal flex-col gap-1 pl-4">
              <li>
                Open{" "}
                <button
                  type="button"
                  className="font-medium text-foreground underline underline-offset-4"
                  onClick={() => openTelegramLink("https://t.me/BotFather")}
                >
                  @BotFather
                </button>
              </li>
              <li>
                Send <code className="rounded-sm bg-muted px-1 text-foreground">/newbot</code>
              </li>
              <li>Copy the token and paste it here</li>
            </ol>
          </HelpPopover>
        </div>
        {/* The frame is drawn by this wrapper and the input ends before the eye button: iOS draws
            the text selection up to the input's own right edge (ignoring its padding), so an input
            running under the button let the selection spill past the field. */}
        <div className={FIELD_FRAME}>
          <Input
            ref={inputRef}
            id="token"
            type={visible ? "text" : "password"}
            value={token}
            onChange={(e) => change(e.target.value)}
            placeholder="123456789:AAH…"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-invalid={!!error}
            aria-describedby={error ? "token-error" : undefined}
            // iOS draws password dots big and touching in a monospace font: spaced sans dots while hidden
            className={cn(
              FIELD_INPUT,
              visible ? "font-mono" : "tracking-[0.2em] placeholder:tracking-normal",
            )}
          />
          {/* empty field: Paste (holding the field for the system menu was too fiddly in Telegram,
              the user); with text: show/hide. A sibling of the input, never over it (iOS gotcha). */}
          {token ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="mr-1.5 shrink-0"
              onClick={toggleVisible}
              aria-label={visible ? "Hide token" : "Show token"}
            >
              {visible ? <EyeOff /> : <Eye />}
            </Button>
          ) : (
            <PasteButton onPaste={change} inputRef={inputRef} />
          )}
        </div>
        {error && (
          <p id="token-error" className="text-sm text-destructive animate-in">
            {error}
          </p>
        )}
        {cantPost && (
          <div role="alert" className="flex flex-col gap-1 rounded-xl bg-destructive/10 px-4 py-3 text-sm animate-in">
            <p className="font-medium text-destructive">This bot can't post in:</p>
            <p className="text-foreground">{cantPost.join(", ")}</p>
            <p className="text-muted-foreground">{cantPostHint}</p>
          </div>
        )}
      </div>

      <Button type="submit" size="cta" disabled={!token || checking}>
        {checking && <LoaderCircle className="animate-spin" />}
        {submitLabel}
      </Button>
    </form>
  );
}
