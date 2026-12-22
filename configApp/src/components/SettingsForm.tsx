import { useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import { BackButton } from "@/components/ui/back-button";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Spinner } from "@/components/ui/spinner";
import { showError } from "@/components/ui/toast";
import { ResetSection } from "@/components/ResetSection";
import { flashBeam } from "@/lib/utils";

interface Props {
  loaded: boolean;
  loadError: string | null;
  dirty: boolean;
  valid: boolean;
  confirm?: { title: string; text: string };
  backLabel?: string;
  onRetry: () => void;
  onSave: () => Promise<void>;
  onReset?: () => Promise<void>;
  onBack: () => void;
  children: ComponentChildren;
}

export function SettingsForm({ loaded, loadError, dirty, valid, confirm, backLabel = "Menu", onRetry, onSave, onReset, onBack, children }: Props) {
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);

  async function save() {
    setBusy(true);
    try {
      await onSave();
      flashBeam(true);
    } catch (e) {
      showError((e as Error).message);
    }
    setBusy(false);
  }

  return (
    <form
      class="flex animate-in flex-col gap-4 p-4 pt-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!dirty || !valid || busy) return;
        if (confirm) setAsking(true);
        else save();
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
        <Spinner size={24} class="my-6 self-center text-muted-foreground" />
      ) : (
        <>
          <fieldset class="flex min-w-0 flex-col gap-4" disabled={busy}>
            {children}
          </fieldset>
          <Button type="submit" disabled={!dirty || !valid || busy}>
            {busy && <Spinner />}
            Save
          </Button>
          {onReset && (
            <ResetSection text="The saved values will be replaced with the defaults. This can't be undone." onReset={onReset} />
          )}
          {confirm && (
            <ConfirmDialog
              open={asking}
              {...confirm}
              action="Save"
              onConfirm={save}
              onClose={() => setAsking(false)}
            />
          )}
        </>
      )}
    </form>
  );
}
