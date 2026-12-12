// Telegram Bot API, called straight from the browser with the user's own bot token.
import type { ApiResponse, ChatFullInfo, ChatMember, Message, Update, User } from "@telegraf/types";

export class BotApiError extends Error {
  /** Telegram error_code, or 0 when Telegram could not be reached. */
  readonly code: number;
  /** 429: seconds Telegram asks to wait. */
  readonly retryAfter?: number;

  constructor(code: number, message: string, retryAfter?: number) {
    super(message);
    this.name = "BotApiError";
    this.code = code;
    this.retryAfter = retryAfter;
  }
}

export async function callBotApi<T>(token: string, method: string, params: object = {}, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
      signal,
    });
  } catch (err) {
    if (signal?.aborted) throw err; // cancelled by us, not a network problem
    throw new BotApiError(0, "Can't reach Telegram. Check your internet connection.");
  }

  const body = (await res.json().catch(() => null)) as ApiResponse<T> | null;
  if (body?.ok) return body.result;

  const code = body?.error_code ?? res.status;
  const retryAfter = body?.parameters?.retry_after;
  throw new BotApiError(code, describeError(code, body?.description, retryAfter), retryAfter);
}

function describeError(code: number, description = "", retryAfter?: number): string {
  // Telegram answers 404 to a token that is malformed, 401 to a revoked one.
  if (code === 401 || code === 404) return "This token doesn't work.";
  if (code === 409) return "Another Lumvia tab or a device is reading this bot. Close other tabs; each device needs its own bot.";
  if (code === 429) return `Too many requests. Try again in ${retryAfter ?? "a few"} seconds.`;
  if (code >= 500) return "Telegram is not responding right now. Try again later.";
  return description || `Telegram error ${code}`;
}

export const getMe = (token: string) => callBotApi<User>(token, "getMe");

export const getChat = (token: string, chatId: string | number) =>
  callBotApi<ChatFullInfo>(token, "getChat", { chat_id: chatId });

export const getChatMember = (token: string, chatId: string | number, userId: number) =>
  callBotApi<ChatMember>(token, "getChatMember", { chat_id: chatId, user_id: userId });

/** Renames the channel in Telegram (the bot needs the "Change channel info" right). */
export const setChatTitle = (token: string, chatId: number, title: string) =>
  callBotApi<true>(token, "setChatTitle", { chat_id: chatId, title });

export const sendMessage = (token: string, chatId: number, text: string) =>
  callBotApi<Message.TextMessage>(token, "sendMessage", { chat_id: chatId, text });

/**
 * Long polling. Passing `offset` confirms (deletes on Telegram's side) every earlier update.
 * `timeout` is in seconds: Telegram holds the request until an update arrives or time runs out.
 * `allowed_updates` is not passed on purpose: Telegram remembers it for the bot.
 */
export const getUpdates = (token: string, params: { offset?: number; timeout?: number }, signal?: AbortSignal) =>
  callBotApi<Update[]>(token, "getUpdates", params, signal);

/** Shape check before calling Telegram: `<bot id>:<secret>`. */
export const TOKEN_PATTERN = /^\d+:[\w-]{30,}$/;
