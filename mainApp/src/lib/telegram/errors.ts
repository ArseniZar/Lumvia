import { BotApiError } from "./bot-api";

/** A problem the app itself found (wrong input, missing right): its message is shown as is. */
export class UserError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UserError";
  }
}

export const GENERIC_ERROR = "Something went wrong. Try again.";

/**
 * The one place that turns any error into the short text the UI shows.
 * `byCode` replaces Telegram's text for some codes where the screen knows better what it means
 * (e.g. getChat 400/403 = "Channel not found").
 */
export function errorText(err: unknown, byCode: Partial<Record<number, string>> = {}): string {
  if (err instanceof BotApiError) return byCode[err.code] ?? err.message;
  if (err instanceof UserError) return err.message;
  return GENERIC_ERROR;
}

/** A Bot API error with one of these codes (0 = Telegram unreachable). */
export const isApiError = (err: unknown, ...codes: number[]): err is BotApiError =>
  err instanceof BotApiError && (codes.length === 0 || codes.includes(err.code));
