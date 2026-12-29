import type { KeyboardEvent } from "react";
import { hsvToHex, type Hsv } from "@/lib/color";
import { cn } from "@/lib/utils";
import { useDrag } from "../hooks/use-drag";

// hue around the circle (0deg = up = red, clockwise), white towards the center
const HUES = "conic-gradient(red, yellow, lime, cyan, blue, magenta, red)";
const WHITE = "radial-gradient(closest-side, white, transparent)";

/**
 * Hue + saturation disc. Brightness is a separate slider; the disc darkens with it, but only
 * partly (down to 30%), so it stays readable at low brightness.
 */
export function ColorWheel({ hsv, onChange, className }: { hsv: Hsv; onChange: (hsv: Hsv) => void; className?: string }) {
  const drag = useDrag((x, y) => {
    const dx = x - 0.5;
    const dy = y - 0.5;
    const h = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
    // past the edge the thumb stays on the edge
    onChange({ ...hsv, h, s: Math.min(1, Math.hypot(dx, dy) * 2) });
  });

  const onKeyDown = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 2;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step / 100], ArrowDown: [0, -step / 100] }[e.key];
    if (!d) return;
    e.preventDefault();
    onChange({ ...hsv, h: (hsv.h + d[0] + 360) % 360, s: Math.min(1, Math.max(0, hsv.s + d[1])) });
  };

  const rad = (hsv.h * Math.PI) / 180;
  const hex = hsvToHex(hsv);

  return (
    <div
      {...drag}
      className={cn("relative aspect-square cursor-crosshair touch-none rounded-full select-none", className)}
      style={{ background: `${WHITE}, ${HUES}` }}
    >
      <div className="pointer-events-none absolute inset-0 rounded-full bg-black" style={{ opacity: (1 - hsv.v) * 0.7 }} />
      <div
        role="slider"
        tabIndex={0}
        aria-label="Color"
        aria-valuetext={hex}
        aria-valuenow={Math.round(hsv.h)}
        aria-valuemin={0}
        aria-valuemax={360}
        onKeyDown={onKeyDown}
        // a small hollow ring: a filled thumb hid under the finger anyway, and the color is
        // shown in the custom swatch below; the dark halo keeps it visible on the white center
        className="absolute size-5 -translate-1/2 rounded-full shadow-[0_0_0_0.0625rem_oklch(0_0_0/0.35),inset_0_0_0_0.0625rem_oklch(0_0_0/0.35),0_0.125rem_0.375rem_oklch(0_0_0/0.4)] border-2 border-white outline-none focus-visible:ring-3 focus-visible:ring-ring"
        style={{
          left: `${50 + Math.sin(rad) * hsv.s * 50}%`,
          top: `${50 - Math.cos(rad) * hsv.s * 50}%`,
        }}
      />
    </div>
  );
}
