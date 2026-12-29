import { House, Power, Settings, type LucideIcon } from "lucide-react";
import { FireworkIcon } from "@/components/FireworkIcon";
import { useHomePower, useTabBar } from "@/hooks/use-tab-bar";
import { TAB_ORDER } from "@/lib/nav-transition";
import { cn } from "@/lib/utils";

/** How each tab (TAB_ORDER) is drawn. */
const TABS: Record<string, { label: string; icon: LucideIcon | typeof FireworkIcon }> = {
  "/effects": { label: "Effects", icon: FireworkIcon },
  "/": { label: "Control", icon: House },
  "/settings": { label: "Settings", icon: Settings },
};

/**
 * Navigation between the main sections.
 * - Phones: a capsule of icons at the bottom, the active one bright with a short bar under it (the
 *   others have a dim one). It is the last item of the shell's column, not an overlay, so it never
 *   covers the controls; sticky keeps it in view while a long page scrolls. On Control the middle
 *   (home) button turns into the power button (the user: one-handed reach; tapping home on
 *   home did nothing anyway), see HomePowerButton.
 * - From lg: a desktop-style column of icons (the user: not the phone capsule turned on its side),
 *   rounded rect, the active item filled; no bars, no labels (title on hover). On Control it is
 *   as wide as one preset and as tall as the presets block, left of the wheel, centered on it, as
 *   far from it as the wheel is from the presets (`[data-nav-anchor]` = presets,
 *   `[data-nav-left]` = the wheel's column). Otherwise fixed at mid height left of the 48rem panel.
 * State and taps: useTabBar.
 */
export function TabBar() {
  const { wide, anchor, pill, isActive, tap, grab, goHome } = useTabBar();

  return (
    <nav
      ref={pill.navRef}
      aria-label="Sections"
      style={anchor ? { top: anchor.top, height: anchor.height, left: anchor.left, right: "auto", width: anchor.width, translate: "none" } : undefined}
      className={cn(
        // its own view-transition group: it stays put while the screen slides
        "z-10 flex items-center gap-1 rounded-full [view-transition-name:tabbar] bg-card/80 p-1 ring-1 ring-border backdrop-blur-md",
        // phones: a bit wider than the custom slot, icons spread out (the user)
        "sticky bottom-[max(0.75rem,env(safe-area-inset-bottom))] mx-auto mt-6 w-full max-w-76 justify-between px-3",
        // lg: a column left of the panel (its left edge is at 50% - 24rem)
        "lg:fixed lg:top-1/2 lg:bottom-auto lg:touch-none lg:right-[calc(50%+26rem)] lg:m-0 lg:w-auto lg:-translate-y-1/2 lg:flex-col lg:items-stretch lg:rounded-2xl lg:p-1.5 xl:right-[calc(50%+28rem)]",
      )}
    >
      {/* lg: one highlight that slides between the items; the active one can be dragged onto another (the user) */}
      {wide && pill.box && (
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute rounded-xl bg-foreground/10",
            !pill.dragging && "transition-[top] duration-200 ease-out",
          )}
          style={pill.box}
        />
      )}
      {TAB_ORDER.map((path, i) => {
        const { label, icon: Icon } = TABS[path];
        const active = isActive(i);
        if (path === "/" && !wide) return <HomePowerButton key={path} active={active} onGo={goHome} />;
        return (
          <button
            key={path}
            type="button"
            aria-label={label}
            title={label}
            aria-current={active ? "page" : undefined}
            {...(wide ? pill.itemProps(i) : {})}
            onClick={() => tap(i)}
            className={cn(
              "flex h-11 w-16 flex-col items-center justify-center gap-1 rounded-full transition-colors outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50",
              "lg:relative lg:size-11 lg:min-h-11 lg:w-full lg:flex-1 lg:rounded-xl",
              // while dragging, only the item under the highlight is bright (no hover)
              active ? "text-foreground" : cn("text-muted-foreground", !pill.dragging && "hover:text-foreground"),
              grab(i) === "grab" && "cursor-grab",
              grab(i) === "grabbing" && "cursor-grabbing",
            )}
          >
            <Icon className="size-6 lg:size-5" strokeWidth={1.75} />
            <span
              className={cn(
                "h-0.5 w-4 rounded-full transition-colors lg:hidden",
                active ? "bg-foreground" : "bg-muted-foreground/30",
              )}
            />
          </button>
        );
      })}
    </nav>
  );
}

/**
 * Phones: the tab bar's middle button. Elsewhere it is the home tab; on Control it becomes the
 * power button, drawn like the other tabs (the user: a filled disc stood out of the bar): a thin
 * power icon over a short bar, both white when on and red when off (no tint in the light's color).
 * The house and power icons cross-fade. State and taps: useHomePower.
 */
function HomePowerButton({ active, onGo }: { active: boolean; onGo: () => void }) {
  const { on, label, tap } = useHomePower(active, onGo);

  // On Control: white = on, red = off (the user: no tint in the light's color)
  const state = active ? (on ? "text-foreground" : "text-destructive") : undefined;
  const fade = "absolute inset-0 m-auto size-6 transition-[opacity,scale] duration-200 ease-out";
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active ? on : undefined}
      aria-current={active ? "page" : undefined}
      onClick={tap}
      className={cn(
        // wider than the other tabs: an easier target for power (the user)
        "flex h-11 w-24 flex-col items-center justify-center gap-1 rounded-full transition-colors outline-none select-none touch-manipulation focus-visible:ring-3 focus-visible:ring-ring/50",
        active ? "text-muted-foreground" : "text-muted-foreground hover:text-foreground",
      )}
    >
      <span className="relative size-6">
        <House className={cn(fade, active ? "scale-50 opacity-0" : "scale-100 opacity-100")} strokeWidth={1.75} />
        <Power
          className={cn(fade, "transition-[opacity,scale,color]", active ? "scale-100 opacity-100" : "scale-50 opacity-0", state)}
          strokeWidth={2}
        />
      </span>
      <span
        className={cn(
          "h-0.5 w-4 rounded-full transition-colors duration-200",
          active ? (on ? "bg-foreground" : "bg-destructive") : "bg-muted-foreground/30",
        )}
      />
    </button>
  );
}
