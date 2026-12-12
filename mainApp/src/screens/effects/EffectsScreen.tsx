import { ScreenHeader } from "@/components/ScreenHeader";

/** Effects tab: not available yet (the user). Just the header, centered like the other screens. */
export function EffectsScreen() {
  return (
    <div className="flex flex-1 flex-col justify-center">
      <ScreenHeader title="Effects" subtitle="Coming soon" />
    </div>
  );
}
