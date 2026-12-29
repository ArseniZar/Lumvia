import { useRef, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import { isFromSettings } from "@/app/back";
import { VT } from "@/lib/nav-transition";
import { getMe, TOKEN_PATTERN } from "@/lib/telegram/bot-api";
import { UserError } from "@/lib/telegram/errors";
import { roomsWithoutPosting } from "@/lib/telegram/rooms";
import { useRequest } from "@/lib/use-request";
import { roomName, useAppStore, type Room } from "@/store/app-store";

/**
 * The token screen: first setup ("Connect your bot") or from Settings ("Change your bot").
 * From Settings the old token stays until a new one passes getMe, so leaving or a bad token
 * changes nothing. With rooms already added, the new bot is checked against them: rooms it can't
 * post in are listed, and a second press keeps the token anyway (cleared when the token is edited).
 */
export function useTokenForm() {
  const navigate = useNavigate();
  const changing = isFromSettings(useLocation().state);
  const setBot = useAppStore((s) => s.setBot);
  const updateRooms = useAppStore((s) => s.updateRooms);
  const rooms = useAppStore((s) => s.rooms);
  // first setup, back from a later step: the saved token is in the field, to check or change
  const saved = useAppStore((s) => s.bot?.token);
  const [token, setToken] = useState(changing ? "" : (saved ?? ""));
  const [visible, setVisible] = useState(false);
  const [cantPost, setCantPost] = useState<Room[] | null>(null);
  const request = useRequest();
  const inputRef = useRef<HTMLInputElement>(null);

  const change = (value: string) => {
    setToken(value.trim());
    request.clearError();
    setCantPost(null);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!TOKEN_PATTERN.test(token)) return request.setError("A token looks like 123456789:AAH…");
    await request.run(async () => {
      const me = await getMe(token);
      if (!me.is_bot) throw new UserError("This token doesn't belong to a bot.");
      let missing = cantPost ?? [];
      if (rooms.length > 0 && cantPost === null) {
        missing = await roomsWithoutPosting(token, me.id, rooms);
        if (missing.length > 0) return setCantPost(missing);
      }
      setBot({ token, id: me.id });
      // Settings warns about these rooms until the bot gets the right (re-checked there)
      if (rooms.length > 0)
        updateRooms(Object.fromEntries(rooms.map((r) => [r.id, { noPost: missing.includes(r) || undefined }])));
      if (changing) navigate(-1);
      // pushed, so Back returns here
      else navigate("/setup/room", VT);
    });
  };

  const go = changing ? "Save" : "Continue";
  return {
    title: changing ? "Change your bot" : "Connect your bot",
    token,
    visible,
    toggleVisible: () => setVisible((v) => !v),
    change,
    submit,
    inputRef,
    error: request.error,
    checking: request.pending,
    cantPost: cantPost?.map(roomName) ?? null,
    cantPostHint: `Make it an admin with the “Post messages” right there, or ${go.toLowerCase()} anyway.`,
    submitLabel: request.pending ? "Checking…" : cantPost ? `${go} anyway` : go,
  };
}
