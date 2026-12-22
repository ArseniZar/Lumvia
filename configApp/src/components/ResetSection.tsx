import { useState } from "preact/hooks";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { showError } from "@/components/ui/toast";
import { flashBeam } from "@/lib/utils";

export function ResetSection({ text, onReset }: { text: string; onReset: () => Promise<void> }) {
  const [asking, setAsking] = useState(false);

  async function reset() {
    try {
      await onReset();
      flashBeam(true);
    } catch (e) {
      showError((e as Error).message);
    }
  }

  return (
    <>
      <Button type="button" variant="ghost" class="w-full text-muted-foreground" onClick={() => setAsking(true)}>
        Reset to defaults
      </Button>
      <ConfirmDialog
        open={asking}
        title="Reset to defaults?"
        text={text}
        action="Reset"
        destructive
        onConfirm={reset}
        onClose={() => setAsking(false)}
      />
    </>
  );
}
