export const SSID_MAX = 32;
export const WIFI_PASSWORD_MAX = 64;
export const AP_PASSWORD_MAX = 63;
export const LED_COUNT_MAX = 300;

const byteLength = (s: string) => new TextEncoder().encode(s).length;

export function nameError(name: string): string | null {
  if (!name) return "Can't be empty.";
  if (byteLength(name) > SSID_MAX) return `Too long: up to ${SSID_MAX} Latin letters, other alphabets take more space.`;
  return null;
}

export function deviceNameError(name: string): string | null {
  return /[\x00-\x1f\x7f]/.test(name) ? "Contains characters that aren't allowed." : nameError(name);
}

export function apPasswordError(password: string): string | null {
  if (/[^\x20-\x7e]/.test(password)) return "Only Latin letters, digits and symbols are allowed.";
  if (password.length < 8) return "At least 8 characters.";
  if (password.length > AP_PASSWORD_MAX) return `Up to ${AP_PASSWORD_MAX} characters.`;
  return null;
}

export function wifiPasswordError(password: string): string | null {
  return /^[\da-f]{64}$/i.test(password) ? null : apPasswordError(password);
}

export function mdnsError(name: string): string | null {
  return name.length <= 32 && /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(name)
    ? null
    : "Latin letters, digits and hyphens inside, up to 32.";
}

export function ledCountError(count: string): string | null {
  return /^\d+$/.test(count) && +count >= 1 && +count <= LED_COUNT_MAX ? null : `Enter a number from 1 to ${LED_COUNT_MAX}.`;
}

export function telegramTokenError(token: string): string | null {
  return /^\d{1,20}:[A-Za-z0-9_-]{30,40}$/.test(token) ? null : "This doesn't look like a bot token: digits, a colon, then 30–40 characters.";
}

const ESP_IMAGE_MAGIC = 0xe9;

export async function firmwareFileError(file: File): Promise<string | null> {
  try {
    const [first] = new Uint8Array(await new Response(file.slice(0, 1)).arrayBuffer());
    return first === ESP_IMAGE_MAGIC ? null : "This isn't a firmware file. Choose firmware.bin.";
  } catch {
    return "Can't read this file.";
  }
}
