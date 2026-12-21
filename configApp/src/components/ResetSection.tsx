import { useState } from "preact/hooks";
import { LoaderCircle } from "lucide-preact";
import { Button } from "@/components/ui/button";

export function ResetSection({ question, onReset }: { question: string; onReset: () => Promise<void> }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  async function reset() {
    setBusy(true);
    try {
      await onReset();
      setResult({ ok: true, text: "Reset to defaults" });
    } catch (e) {
      setResult({ ok: false, text: (e as Error).message });
    }
    setBusy(false);
    setConfirming(false);
  }

  if (!confirming) {
    return (
      <div class="flex flex-col gap-2 text-center text-sm">
        <Button
          type="button"
          variant="ghost"
          class="text-muted-foreground"
          onClick={() => {
            setResult(null);
            setConfirming(true);
          }}
        >
          Reset to defaults
        </Button>
        {result && (
          <p role="status" class={result.ok ? "text-success" : "text-destructive"}>
            {result.text}
          </p>
        )}
      </div>
    );
  }

  return (
    <div class="space-y-3">
      <p class="text-sm text-muted-foreground">{question}</p>
      <div class="flex gap-2">
        <Button type="button" variant="outline" class="flex-1" disabled={busy} onClick={() => setConfirming(false)}>
          Cancel
        </Button>
        <Button type="button" variant="outline" class="flex-1 text-destructive" disabled={busy} onClick={reset}>
          {busy && <LoaderCircle size={16} class="animate-spin" />}
          Reset
        </Button>
      </div>
    </div>
  );
}
