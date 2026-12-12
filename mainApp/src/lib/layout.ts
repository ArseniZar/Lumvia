/**
 * Phone width of the color wheel: 18rem, smaller on short screens so the wheel, the presets and
 * the tab bar fit without scrolling. The tab bar uses the same width so the two line up.
 * A full class string, so Tailwind sees it.
 */
export const PHONE_WHEEL_W = "w-[clamp(12rem,calc(100dvh-24rem),18rem)]";

/** The same with the presets row turned off in Settings: its ~3rem go to the wheel. */
export const PHONE_WHEEL_W_NO_PRESETS = "w-[clamp(12rem,calc(100dvh-21rem),18rem)]";
