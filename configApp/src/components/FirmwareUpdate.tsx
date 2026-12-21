import { useEffect, useRef, useState } from "preact/hooks";
import { Check, FileUp } from "lucide-preact";
import { api, UnreachableError } from "@/lib/api";
import { firmwareFileError } from "@/lib/validate";
import { BackButton } from "@/components/ui/back-button";
import { Button } from "@/components/ui/button";

interface Props {
  onPause: () => void;
  onResume: () => void;
  onBack: () => void;
}

export function FirmwareUpdate({ onPause, onResume, onBack }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const upload = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      upload.current?.abort();
      onResume();
    },
    [],
  );

  async function choose(picked: File | undefined) {
    if (!picked) return;
    setError(null);
    setFile(null);
    const problem = await firmwareFileError(picked);
    if (problem) setError(problem);
    else setFile(picked);
  }

  async function start() {
    const controller = (upload.current = new AbortController());
    setError(null);
    setProgress(0);
    onPause();
    try {
      await api.uploadFirmware(file!, setProgress, controller.signal);
      setDone(true);
    } catch (e) {
      if (controller.signal.aborted) return;
      setError(
        e instanceof UnreachableError
          ? "Lost connection to the device. If the update didn't finish, the current firmware keeps running."
          : (e as Error).message,
      );
      setProgress(null);
      onResume();
    }
  }

  if (done) {
    return (
      <div class="flex animate-in flex-col items-center gap-4 px-6 py-10 text-center">
        <div class="flex size-14 animate-pop items-center justify-center rounded-full bg-success/15 text-success">
          <Check size={28} />
        </div>
        <div class="space-y-1">
          <h2 class="text-lg font-semibold">Firmware uploaded</h2>
          <p class="text-sm text-muted-foreground">
            The controller is restarting, so your phone will disconnect from it. You can close this page. To open setup
            again, hold the button on the controller and reconnect to its access point.
          </p>
        </div>
      </div>
    );
  }

  if (progress !== null) {
    const percent = Math.floor(progress * 100);
    return (
      <div class="flex animate-in flex-col gap-4 px-4 py-8">
        <div class="flex justify-between gap-3 text-sm font-medium">
          <span>{percent < 100 ? "Uploading…" : "Finishing…"}</span>
          <span class="tabular-nums">{percent}%</span>
        </div>
        <div
          role="progressbar"
          aria-label="Upload progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          class="h-2 overflow-hidden rounded-full bg-muted"
        >
          <div class="h-full rounded-full bg-primary transition-[width]" style={{ width: `${percent}%` }} />
        </div>
        <p class="text-sm text-muted-foreground">
          Don't turn off the controller. Keep this page open and your phone's screen on.
        </p>
      </div>
    );
  }

  return (
    <div class="flex animate-in flex-col gap-4 p-4 pt-2">
      <BackButton label="Menu" onClick={onBack} />
      <input
        ref={input}
        type="file"
        class="hidden"
        onChange={(e) => {
          choose(e.currentTarget.files?.[0]);
          e.currentTarget.value = "";
        }}
      />
      <button
        type="button"
        class="flex flex-col items-center gap-2 rounded-lg border border-dashed border-input px-4 py-8 text-sm outline-none transition-colors hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring"
        onClick={() => input.current!.click()}
      >
        <FileUp size={24} class="text-muted-foreground" />
        {file ? (
          <>
            <span class="font-medium break-all">{file.name}</span>
            <span class="text-muted-foreground">{Math.ceil(file.size / 1024)} KB · tap to change</span>
          </>
        ) : (
          <>
            <span class="font-medium">Choose a file</span>
            <span class="text-muted-foreground">firmware.bin</span>
          </>
        )}
      </button>
      {error && <p class="text-sm text-destructive">{error}</p>}
      <p class="text-sm text-muted-foreground">
        Use only firmware made for this controller. If it doesn't work, it can be replaced only over USB.
      </p>
      <Button disabled={!file} onClick={start}>
        Update
      </Button>
    </div>
  );
}
