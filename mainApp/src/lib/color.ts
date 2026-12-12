/**
 * Colors for the control panel. The panel keeps HSV, not hex: a hex color loses its hue at white
 * or black (and its saturation at black), which would make the wheel's thumb jump.
 * h: 0–360 (0 = red, clockwise on the wheel), s and v: 0–1.
 */
export type Hsv = { h: number; s: number; v: number };

/** Lowest brightness the slider allows: black would look like "off", which is the power button's job. */
export const MIN_VALUE = 0.05;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

export function hsvToRgb({ h, s, v }: Hsv): [number, number, number] {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return [f(5), f(3), f(1)].map((c) => Math.round(c * 255)) as [number, number, number];
}

export function hsvToHex(hsv: Hsv): string {
  return "#" + hsvToRgb(hsv).map((c) => c.toString(16).padStart(2, "0")).join("");
}

/** WCAG relative luminance of `#rrggbb`. */
function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const x = c / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Text color for a swatch of `hsv`: the complementary color (opposite hue). Tried as is, then
 * bright, then dark; the first that reads (contrast ≥ 2.7, enough for large bold text) wins.
 * Greys have no opposite hue: they end up with a dark or light grey, else black or white.
 */
export function textOn(hsv: Hsv): string {
  const bg = hsvToHex(hsv);
  const h = (hsv.h + 180) % 360;
  for (const v of [hsv.v, 1, 0.35]) {
    const comp = hsvToHex({ ...hsv, h, v });
    if (contrast(bg, comp) >= 2.7) return comp;
  }
  return contrast(bg, "#000000") >= contrast(bg, "#ffffff") ? "#000000" : "#ffffff";
}

/** `#rrggbb`, `rrggbb`, `#rgb` or `rgb` (any case) → `#rrggbb`, or null. */
export function parseHex(input: string): string | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(input.trim());
  if (!m) return null;
  const hex = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
  return "#" + hex.toLowerCase();
}

/**
 * `#rrggbb` → HSV. Where the hex has no hue (grey) or no saturation (black), `keep` supplies it,
 * so the thumb stays put. The value is raised to MIN_VALUE.
 */
export function hexToHsv(hex: string, keep?: Hsv): Hsv {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => c / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = keep?.h ?? 0;
  if (d > 0) {
    if (max === r) h = 60 * (((g - b) / d + 6) % 6);
    else if (max === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
  }
  const s = max > 0 ? d / max : (keep?.s ?? 0);
  return { h, s: clamp01(s), v: Math.max(MIN_VALUE, max) };
}
