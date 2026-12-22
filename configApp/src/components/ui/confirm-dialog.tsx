import { useEffect, useRef, useState } from "preact/hooks";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

interface Props {
  open: boolean;
  title: string;
  text: string;
  action: string;
  destructive?: boolean;
  onConfirm: () => Promise<void> | void;
  onClose: () => void;
}

export function ConfirmDialog({ open, title, text, action, destructive, onConfirm, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const dialog = ref.current!;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const cancel = () => !busy && onClose();

  async function confirm() {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
      onClose();
    }
  }

  return (
    <dialog
      ref={ref}
      class="m-auto w-[calc(100%-3rem)] max-w-72 rounded-xl border border-border bg-card p-0 text-card-foreground shadow-xl backdrop:bg-[rgb(0_0_0/0.6)] open:animate-in sm:max-w-sm"
      onCancel={(e) => {
        e.preventDefault();
        cancel();
      }}
      onClick={(e) => e.target === ref.current && cancel()}
    >
      <div
        tabIndex={-1}
        autoFocus
        class="flex flex-col gap-4 p-4 outline-none sm:gap-5 sm:p-5"
      >
        <div class="space-y-1.5">
          <h2 class="text-base font-semibold sm:text-lg">{title}</h2>
          <p class="text-[13px] leading-snug text-muted-foreground sm:text-sm">{text}</p>
        </div>
        <div class="flex flex-row-reverse gap-2">
          <Button
            type="button"
            variant={destructive ? "destructive" : "default"}
            size="sm"
            class="flex-1 sm:h-11"
            disabled={busy}
            onClick={confirm}
          >
            {busy && <Spinner />}
            {action}
          </Button>
          <Button type="button" variant="outline" size="sm" class="flex-1 sm:h-11" disabled={busy} onClick={cancel}>
            Cancel
          </Button>
        </div>
      </div>
    </dialog>
  );
}
