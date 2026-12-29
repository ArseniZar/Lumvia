import type { KeyboardEvent } from "react";
import { hsvToHex, MIN_VALUE, type Hsv } from "@/lib/color";
import { cn } from "@/lib/utils";
import { useDrag } from "../hooks/use-drag";

/** Brightness = the color's value, MIN_VALUE…1. The track runs from the dimmest to the full color. */
export function BrightnessSlider({ hsv, onChange, className }: { hsv: Hsv; onChange: (hsv: Hsv) => void; className?: string }) {
  const toValue = (p: number) => MIN_VALUE + Math.min(1, Math.max(0, p)) * (1 - MIN_VALUE);
  const pos = (hsv.v - MIN_VALUE) / (1 - MIN_VALUE);
  const drag = useDrag((x) => onChange({ ...hsv, v: toValue(x) }));

  const onKeyDown = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 0.1 : 0.02;
    const d = { ArrowLeft: -step, ArrowDown: -step, ArrowRight: step, ArrowUp: step }[e.key];
    if (d === undefined) return;
    e.preventDefault();
    onChange({ ...hsv, v: toValue(pos + d) });
  };

  return (
    // the thumb's center runs the full track, so at the ends it hangs half outside
    <div {...drag} className={cn("relative h-8 cursor-pointer touch-none select-none", className)}>
      <div
        className="absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 rounded-full ring-1 ring-border"
        style={{
          background: `linear-gradient(to right, ${hsvToHex({ ...hsv, v: MIN_VALUE })}, ${hsvToHex({ ...hsv, v: 1 })})`,
        }}
      />
      <div
        role="slider"
        tabIndex={0}
        aria-label="Brightness"
        aria-valuemin={Math.round(MIN_VALUE * 100)}
        aria-valuemax={100}
        aria-valuenow={Math.round(hsv.v * 100)}
        aria-valuetext={`${Math.round(hsv.v * 100)}%`}
        onKeyDown={onKeyDown}
        className="absolute top-1/2 size-6 -translate-1/2 rounded-full bg-white shadow-[0_0.125rem_0.5rem_oklch(0_0_0/0.4)] outline-none focus-visible:ring-3 focus-visible:ring-ring"
        style={{ left: `${pos * 100}%` }}
      />
    </div>
  );
}
