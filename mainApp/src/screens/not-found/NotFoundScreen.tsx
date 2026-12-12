import { useNavigate } from "react-router";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Button } from "@/components/ui/button";
import { VT } from "@/lib/nav-transition";

/** Unknown address (an old or mistyped link): say so and offer the way home (the guards send on
 *  to setup if the app isn't set up yet). */
export function NotFoundScreen() {
  const navigate = useNavigate();
  return (
    <div className="flex flex-1 flex-col justify-center gap-6">
      <ScreenHeader title="Page not found" />
      <Button size="cta" onClick={() => navigate("/", { ...VT, replace: true })}>
        Home
      </Button>
    </div>
  );
}
