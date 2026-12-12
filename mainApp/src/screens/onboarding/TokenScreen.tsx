import { useState, type FormEvent } from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useLocation, useNavigate } from "react-router";
import { BackButton, isFromSettings } from "@/components/BackButton";
import { HelpPopover } from "@/components/HelpPopover";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BotApiError, getMe, TOKEN_PATTERN } from "@/lib/telegram/bot-api";
import { canPost } from "@/screens/settings/use-room-check";
import { openTelegramLink } from "@/lib/telegram/mini-app";
import { cn } from "@/lib/utils";
import { roomName, useAppStore, type Room } from "@/store/app-store";
import { VT } from "@/lib/nav-transition";

export function TokenScreen() {
  const navigate = useNavigate();
  // From Settings (Change): Back, "Save", and back to Settings. The old token stays until a new
  // one passes getMe, so leaving or a bad token changes nothing.
  const changing = isFromSettings(useLocation().state);
  const setBot = useAppStore((s) => s.setBot);
  const updateRooms = useAppStore((s) => s.updateRooms);
  const rooms = useAppStore((s) => s.rooms);
  // Changing: rooms the new bot can't post in (names), found on the first Save; a second Save
  // keeps the new token anyway. Cleared when the token is edited.
  const [cantPost, setCantPost] = useState<Room[] | null>(null);
  const [token, setToken] = useState("");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const change = (value: string) => {
    setToken(value.trim());
    setError(null);
    setCantPost(null);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!TOKEN_PATTERN.test(token)) {
      setError("A token looks like 123456789:AAH…");
      return;
    }
    setChecking(true);
    try {
      const me = await getMe(token);
      if (!me.is_bot) throw new BotApiError(0, "This token doesn't belong to a bot.");
      let missing = cantPost ?? [];
      if (changing && cantPost === null) {
        missing = await roomsWithoutPosting(token, me.id, rooms);
        if (missing.length > 0) {
          setCantPost(missing);
          return;
        }
      }
      setBot({ token, id: me.id });
      // Settings warns about these rooms until the bot gets the right (re-checked there)
      if (changing) updateRooms(Object.fromEntries(rooms.map((r) => [r.id, { noPost: missing.includes(r) || undefined }])));
      if (changing) navigate(-1);
      else navigate("/setup/room", { ...VT, replace: true });
    } catch (err) {
      setError(err instanceof BotApiError ? err.message : "Something went wrong. Try again.");
    } finally {
      setChecking(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col justify-center gap-6">
      {changing && <BackButton />}
      <ScreenHeader title={changing ? "Change your bot" : "Connect your bot"} />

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
        <div className="flex h-11 items-center rounded-xl border border-input transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 has-aria-invalid:border-destructive has-aria-invalid:ring-3 has-aria-invalid:ring-destructive/20 dark:bg-input/30 dark:has-aria-invalid:border-destructive/50 dark:has-aria-invalid:ring-destructive/40">
          <Input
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
              "h-full min-w-0 flex-1 rounded-none border-0 bg-transparent pr-2 focus-visible:ring-0 aria-invalid:ring-0 dark:bg-transparent",
              visible ? "font-mono" : "tracking-[0.2em] placeholder:tracking-normal",
            )}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="mr-1.5 shrink-0"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Hide token" : "Show token"}
          >
            {visible ? <EyeOff /> : <Eye />}
          </Button>
        </div>
        {error && (
          <p id="token-error" className="text-sm text-destructive animate-in">
            {error}
          </p>
        )}
        {cantPost && (
          <div role="alert" className="flex flex-col gap-1 rounded-xl bg-destructive/10 px-4 py-3 text-sm animate-in">
            <p className="font-medium text-destructive">This bot can't post in:</p>
            <p className="text-foreground">{cantPost.map(roomName).join(", ")}</p>
            <p className="text-muted-foreground">Make it an admin with the “Post messages” right there, or save anyway.</p>
          </div>
        )}
      </div>

      <Button type="submit" size="cta" disabled={!token || checking}>
        {checking && <LoaderCircle className="animate-spin" />}
        {checking ? "Checking…" : changing ? (cantPost ? "Save anyway" : "Save") : "Continue"}
      </Button>
    </form>
  );
}

/** Rooms where this bot is not an admin that can post (or can't be checked). */
async function roomsWithoutPosting(token: string, botId: number, rooms: Room[]) {
  const ok = await Promise.all(rooms.map((room) => canPost(token, botId, room.id)));
  return rooms.filter((_, i) => !ok[i]);
}
