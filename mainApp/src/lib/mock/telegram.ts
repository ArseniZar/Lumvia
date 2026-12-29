// Fake Telegram Bot API for `pnpm dev:mock` (vite --mode mock). Loaded only in that mode,
// so it never ends up in the production bundle. Wraps window.fetch for api.telegram.org.
//
// Behaviour:
//   getMe         any token works, except one starting with "0:" (→ 401)
//   getChat       any channel works; a ref containing "group" is a group, "missing" → 400
//   getChatMember the bot is an admin who can post; a channel ref containing "readonly" → can't post
//   setChatTitle  renames (getChat returns the new title); a ref containing "norename" → 400 no rights
//   rooms         "@mylights" or -1001234567890 is "Living room" with ten devices; any other
//                 ref is its own room, titled from the ref ("@bed_room" → "Bed room"), with 2–5 devices
//   sendMessage   `scan` → Living room: one device every 0.3 s, all ten within 3 s
//                 `state` → current color after 0.5 s; to FF:FF:… every device in the room answers
//                 (devices whose MAC ends in 3 or 6 start off; colors differ per MAC, some equal
//                 presets) and `info` (name); `update` changes it (no reply); `rename` changes the
//                 name (no reply; a name containing "fail" → 422 after 0.5 s)
//   getUpdates    real offset/long-poll semantics, abort-aware
import type { Update } from "@telegraf/types";
import { ALL_DEVICES, type Command, type Reply } from "@/lib/protocol/device-messages";

const DEVICES = [
  { id: "AA:BB:CC:DD:EE:01", name: "Led", delay: 300 },
  { id: "AA:BB:CC:DD:EE:02", name: "Desk lamp", delay: 600 },
  { id: "AA:BB:CC:DD:EE:03", name: "Shelf", delay: 900 },
  { id: "AA:BB:CC:DD:EE:04", name: "Bed strip", delay: 1200 },
  { id: "AA:BB:CC:DD:EE:05", name: "Window", delay: 1500 },
  { id: "AA:BB:CC:DD:EE:06", name: "Hallway", delay: 1800 },
  { id: "AA:BB:CC:DD:EE:07", name: "Kitchen", delay: 2100 },
  { id: "AA:BB:CC:DD:EE:08", name: "Mirror", delay: 2400 },
  { id: "AA:BB:CC:DD:EE:09", name: "TV backlight", delay: 2700 },
  { id: "AA:BB:CC:DD:EE:0A", name: "Balcony", delay: 3000 },
];
const DEFAULT_ROOM = -1001234567890;

const OTHER_NAMES = ["Ceiling", "Night light", "Wardrobe", "Desk", "Floor lamp"];

const state = new Map<string, { color: string; status: boolean }>();
// different colors per device (some equal to the default presets, to see them get selected)
const MOCK_COLORS = ["#ff8800", "#00bfff", "#ff3366", "#ffffff", "#8000ff", "#33cc66", "#ffd23f", "#ff00ff"];
const stateOf = (id: string) =>
  state.get(id) ?? { color: MOCK_COLORS[parseInt(id.slice(-1), 16) % MOCK_COLORS.length], status: !/[36]$/.test(id) };
// Replies wait in `pending` until due; like Telegram, an update gets its id when it is delivered,
// so ids grow in delivery order (numbering at send time let a later-sent but earlier-due reply
// confirm, and drop, earlier-sent replies that were not due yet).
const pending: { post: object; due: number }[] = [];
const delivered: Update[] = [];
function deliver() {
  pending.sort((a, b) => a.due - b.due);
  while (pending.length && pending[0].due <= Date.now()) {
    delivered.push({ update_id: nextUpdateId++, channel_post: pending.shift()!.post } as Update);
  }
}
let nextUpdateId = 1000;
let nextMessageId = 1;
const roomRefs = new Map<string, string>(); // chat id → what the user typed, for readonly/group tricks

const isLivingRoom = (chatId: number) => chatId === DEFAULT_ROOM || (roomRefs.get(String(chatId)) ?? "").includes("mylights");

/** Device names set with `rename`. */
const names = new Map<string, string>();
/** Titles set with setChatTitle. */
const titles = new Map<number, string>();

function titleOf(chatId: number) {
  const renamed = titles.get(chatId);
  if (renamed) return renamed;
  const ref = roomRefs.get(String(chatId));
  if (!ref || isLivingRoom(chatId)) return "Living room";
  const words = ref.replace(/^.*[/@]/, "").split(/[_-]+/).filter(Boolean).join(" ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Devices that answer a scan in this room. Other rooms get their own MACs (4th byte = room). */
function devicesIn(chatId: number) {
  if (isLivingRoom(chatId)) return DEVICES;
  const byte = (Math.abs(chatId) % 255).toString(16).padStart(2, "0").toUpperCase();
  return OTHER_NAMES.slice(0, 2 + (Math.abs(chatId) % 4)).map((name, i) => ({
    id: `AA:BB:CC:${byte}:EE:0${i + 1}`,
    name,
    delay: 300 + i * 300,
  }));
}

function infoOf(chatId: number, id: string) {
  const d = devicesIn(chatId).find((x) => x.id === id);
  return { name: names.get(id) ?? d?.name ?? "Led", mdnsName: "lumvia" };
}

function post(chatId: number, reply: Reply, delay: number) {
  pending.push({
    due: Date.now() + delay,
    post: {
      message_id: nextMessageId++,
      date: Math.floor(Date.now() / 1000),
      chat: { id: chatId, type: "channel", title: titleOf(chatId) },
      text: JSON.stringify(reply),
    },
  });
}

function chatIdOf(ref: string | number): number {
  const n = Number(ref);
  if (Number.isFinite(n)) return n;
  const id = DEFAULT_ROOM - [...String(ref)].reduce((a, c) => a + c.charCodeAt(0), 0);
  roomRefs.set(String(id), String(ref));
  return id;
}

const fail = (error_code: number, description: string) => ({ ok: false, error_code, description });
const sleep = (ms: number, signal?: AbortSignal | null) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

async function handle(token: string, method: string, p: Record<string, unknown>, signal?: AbortSignal | null) {
  await sleep(250, signal); // feel of a network round trip
  if (token.startsWith("0:")) return fail(401, "Unauthorized");

  switch (method) {
    case "getMe":
      return { ok: true, result: { id: Number(token.split(":")[0]), is_bot: true, first_name: "Mock bot", username: "mock_bot" } };

    case "getChat": {
      const ref = String(p.chat_id);
      if (ref.includes("missing")) return fail(400, "Bad Request: chat not found");
      const id = chatIdOf(ref);
      const type = ref.includes("group") ? "supergroup" : "channel";
      return { ok: true, result: { id, type, title: type === "channel" ? titleOf(id) : "Some group" } };
    }

    case "getChatMember": {
      const readonly = (roomRefs.get(String(p.chat_id)) ?? "").includes("readonly");
      return {
        ok: true,
        result: { status: "administrator", user: { id: p.user_id, is_bot: true, first_name: "Mock bot" }, can_post_messages: !readonly },
      };
    }

    case "setChatTitle": {
      // a channel ref containing "norename" → the bot lacks "Change channel info"
      if ((roomRefs.get(String(p.chat_id)) ?? "").includes("norename"))
        return fail(400, "Bad Request: not enough rights to change chat title");
      titles.set(Number(p.chat_id), String(p.title));
      return { ok: true, result: true };
    }

    case "sendMessage": {
      const chatId = Number(p.chat_id);
      const cmd = JSON.parse(String(p.text)) as Command;
      if (cmd.command === "scan") {
        for (const d of devicesIn(chatId)) {
          const name = names.get(d.id) ?? d.name;
          post(chatId, { ok: true, code: 200, command: "scan", id: d.id, info: { name, mdnsName: d.name.toLowerCase() } }, d.delay);
        }
      } else if (cmd.command === "state" && cmd.id === ALL_DEVICES) {
        for (const d of devicesIn(chatId)) {
          post(chatId, { ok: true, code: 200, command: "state", id: d.id, state: stateOf(d.id), info: infoOf(chatId, d.id) }, d.delay + 150);
        }
      } else if (cmd.command === "state") {
        post(chatId, { ok: true, code: 200, command: "state", id: cmd.id, state: stateOf(cmd.id), info: infoOf(chatId, cmd.id) }, 500);
      } else if (cmd.command === "rename") {
        if (cmd.name.includes("fail"))
          post(chatId, { ok: false, code: 422, command: "rename", id: cmd.id, message: "Field 'name' must be 1-32 characters" }, 500);
        else names.set(cmd.id, cmd.name);
      } else if (cmd.command === "update") {
        state.set(cmd.id, { color: cmd.color.toLowerCase(), status: cmd.status });
      }
      return { ok: true, result: { message_id: nextMessageId++, date: 0, chat: { id: chatId, type: "channel" }, text: p.text } };
    }

    case "getUpdates": {
      const offset = typeof p.offset === "number" ? p.offset : undefined;
      deliver();
      if (offset !== undefined && offset > 0) {
        while (delivered.length && delivered[0].update_id < offset) delivered.shift();
      }
      if (offset === -1) return { ok: true, result: delivered.slice(-1) };
      const deadline = Date.now() + Number(p.timeout ?? 0) * 1000;
      while (delivered.length === 0 && Date.now() < deadline) {
        await sleep(100, signal);
        deliver();
      }
      return { ok: true, result: delivered.slice() };
    }

    default:
      return fail(404, `Mock: ${method} is not implemented`);
  }
}

const realFetch = window.fetch.bind(window);
window.fetch = async (input, init) => {
  const url = String(input instanceof Request ? input.url : input);
  const m = url.match(/^https:\/\/api\.telegram\.org\/bot([^/]+)\/(\w+)/);
  if (!m) return realFetch(input, init);
  const params = init?.body ? JSON.parse(String(init.body)) : {};
  const body = await handle(decodeURIComponent(m[1]), m[2], params, init?.signal);
  return new Response(JSON.stringify(body), {
    status: body.ok ? 200 : (body as { error_code: number }).error_code,
    headers: { "content-type": "application/json" },
  });
};

console.info("[mock] Telegram Bot API is faked (pnpm dev:mock)");
