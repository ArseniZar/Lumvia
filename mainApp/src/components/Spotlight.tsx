import { cn } from "@/lib/utils";

// Faint grain over the cone: the light is so dim that an 8-bit gradient breaks into visible steps
// (bands, blocks) on big screens; noise dithers them away.
const NOISE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

const CONE =
  "conic-gradient(at 50% 0%, transparent calc(180deg - var(--spot)), var(--glow-beam) calc(180deg - var(--spot) / 4), var(--glow-beam) calc(180deg + var(--spot) / 4), transparent calc(180deg + var(--spot)))";
const FADE = "linear-gradient(to bottom, transparent, black 30%, black 85%, transparent)";

/**
 * Stage light from the top of the screen onto the header it sits behind (the LUMVIA wordmark).
 * Put it inside a `relative isolate` parent. The cone starts at the viewport top and ends on the
 * parent, so the light lands on the header wherever the layout puts it, on any screen height.
 * It fades in at the top and out at the header: no hard edges.
 */
export function Spotlight({ color }: { color?: string | null }) {
  return (
    <div
      aria-hidden
      // wider than any screen (html clips the overflow), so the wedge never hits the box sides
      // --spot = half-angle of the cone: narrow on phones (tall screens make it wide), wider from sm
      // the colored light on Control is wider on phones (the user): 14deg instead of 10
      className={cn(
        "pointer-events-none absolute -bottom-12 left-1/2 -z-10 h-[100dvh] w-[200vw] -translate-x-1/2 sm:[--spot:20deg]",
        color ? "[--spot:14deg]" : "[--spot:10deg]",
      )}
      // fades in at the top, stays lit through the header, fades out just below it
      // color: the cone takes it (strength per theme: --glow-tint); --glow-beam is a registered
      // <color> property (globals.css), so the change fades instead of jumping
      style={{
        maskImage: FADE,
        transition: "--glow-beam 600ms ease",
        ...(color && { "--glow-beam": `color-mix(in oklch, ${color} var(--glow-tint), transparent)` }),
      }}
    >
      {/* 0deg points up in conic-gradient, so the wedge around 180deg points down */}
      <div className="absolute inset-0" style={{ background: CONE }} />
      <div
        className="absolute inset-0 opacity-(--glow-noise)"
        style={{ backgroundImage: NOISE, maskImage: CONE.replaceAll("var(--glow-beam)", "black") }}
      />
    </div>
  );
}
