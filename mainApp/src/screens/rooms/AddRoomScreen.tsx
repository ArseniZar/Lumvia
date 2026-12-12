import { useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import { useLocation, useNavigate } from "react-router";
import { BackButton, FROM_SETTINGS, isFromSettings } from "@/components/BackButton";
import { HelpPopover } from "@/components/HelpPopover";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BotApiError, getChat, getChatMember } from "@/lib/telegram/bot-api";
import { parseChannelRef } from "@/lib/telegram/channel-ref";
import { useAppStore } from "@/store/app-store";
import { VT } from "@/lib/nav-transition";

export function AddRoomScreen() {
  const navigate = useNavigate();
  // From Settings: Back; after the device search it returns there. Nothing is added before success.
  const fromSettings = isFromSettings(useLocation().state);
  const bot = useAppStore((s) => s.bot)!;
  const addRoom = useAppStore((s) => s.addRoom);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const change = (text: string) => {
    setValue(text);
    setError(null);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const ref = parseChannelRef(value);
    if ("error" in ref) {
      setError(ref.error);
      return;
    }
    setChecking(true);
    try {
      const chat = await getChat(bot.token, ref.chatId);
      if (chat.type !== "channel") throw new BotApiError(0, "This is a group or a chat, not a channel.");

      const member = await getChatMember(bot.token, chat.id, bot.id);
      if (member.status !== "administrator" || !member.can_post_messages) {
        throw new BotApiError(0, "Make your bot an admin with the “Post messages” right.");
      }

      addRoom({ id: chat.id, title: chat.title, username: chat.username, inviteLink: chat.invite_link });
      navigate("/setup/devices", { ...VT, replace: true, state: fromSettings ? FROM_SETTINGS : undefined });
    } catch (err) {
      setError(describe(err));
    } finally {
      setChecking(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col justify-center gap-6">
      {fromSettings && <BackButton />}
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
        <Input
          id="channel"
          value={value}
          onChange={(e) => change(e.target.value)}
          placeholder="t.me/… or @channel"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-invalid={!!error}
          aria-describedby={error ? "channel-error" : undefined}
          className="h-11"
        />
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

function describe(err: unknown): string {
  if (!(err instanceof BotApiError)) return "Something went wrong. Try again.";
  // getChat: 400 "chat not found", 403 "bot is not a member of the channel chat"
  if (err.code === 400 || err.code === 403) return "Channel not found, or your bot isn't in it.";
  return err.message;
}
