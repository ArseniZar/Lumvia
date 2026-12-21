import { useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import { LoaderCircle } from "lucide-preact";
import { BackButton } from "@/components/ui/back-button";
import { Button } from "@/components/ui/button";
import { ResetSection } from "@/components/ResetSection";

interface Props {
  loaded: boolean;
  loadError: string | null;
  dirty: boolean;
  valid: boolean;
  warning?: string | false;
  backLabel?: string;
  onRetry: () => void;
  onSave: () => Promise<void>;
  onReset?: () => Promise<void>;
  onBack: () => void;
  children: ComponentChildren;
}

export function SettingsForm({ loaded, loadError, dirty, valid, warning, backLabel = "Menu", onRetry, onSave, onReset, onBack, children }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function save() {
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      await onSave();
      setSaved(true);
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  return (
    <form
      class="flex animate-in flex-col gap-4 p-4 pt-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (dirty && valid && !busy) save();
      }}
    >
      <BackButton label={backLabel} onClick={onBack} />

      {loadError ? (
        <>
          <p class="text-sm text-destructive">{loadError}</p>
          <Button type="button" variant="outline" onClick={onRetry}>
            Try again
          </Button>
        </>
      ) : !loaded ? (
        <LoaderCircle size={24} class="my-6 animate-spin self-center text-muted-foreground" aria-label="Loading" />
      ) : (
        <>
          <fieldset class="flex min-w-0 flex-col gap-4" disabled={busy}>
            {children}
          </fieldset>

          <p role="status" class={error ? "text-sm text-destructive" : "text-sm text-success"} hidden={!error && (!saved || dirty)}>
            {error ?? "Saved"}
          </p>

          {warning && <p class="text-sm text-muted-foreground">{warning}</p>}
          <Button type="submit" disabled={!dirty || !valid || busy}>
            {busy && <LoaderCircle size={16} class="animate-spin" />}
            Save
          </Button>
          {onReset && <ResetSection question="Reset these settings to defaults? This can't be undone." onReset={onReset} />}
        </>
      )}
    </form>
  );
}
