import { useEffect, useRef, useState } from "preact/hooks";
import { Check, FileCheck, FileUp } from "lucide-preact";
import { api, UnreachableError } from "@/lib/api";
import { firmwareFileError } from "@/lib/validate";
import { BackButton } from "@/components/ui/back-button";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StatusScreen } from "@/components/ui/status-screen";
import { showError } from "@/components/ui/toast";
import { cn, flashBeam } from "@/lib/utils";

const NO_FILE_PICKER = /Macintosh/.test(navigator.userAgent) && !/Safari|Firefox/.test(navigator.userAgent) && !navigator.maxTouchPoints;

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
  const [dragging, setDragging] = useState(false);
  const [asking, setAsking] = useState(false);
  const upload = useRef<AbortController | null>(null);

  useEffect(() => {
    const keepPage = (e: DragEvent) => e.preventDefault();
    addEventListener("dragover", keepPage);
    addEventListener("drop", keepPage);
    return () => {
      removeEventListener("dragover", keepPage);
      removeEventListener("drop", keepPage);
      upload.current?.abort();
      onResume();
    };
  }, []);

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
      flashBeam(true);
    } catch (e) {
      if (controller.signal.aborted) return;
      showError(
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
      <StatusScreen icon={<Check size={28} />} tone="success" title="Firmware uploaded">
        The controller is restarting, so your phone will disconnect from it. You can close this page. To open setup again,
        hold the button on the controller and reconnect to its access point.
      </StatusScreen>
    );
  }

  if (progress !== null) {
    const percent = Math.floor(progress * 100);
    return (
      <div class="flex animate-in flex-col gap-4 px-6 py-8">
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
      <label
        class={cn(
          "flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed px-4 py-8 text-sm transition-colors hover:bg-accent/60 has-focus-visible:ring-2 has-focus-visible:ring-ring [&>*]:pointer-events-none",
          dragging ? "border-foreground bg-accent/60" : file ? "border-solid border-foreground/40" : "border-input",
        )}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          choose(e.dataTransfer?.files[0]);
        }}
      >
        <input
          type="file"
          class="sr-only"
          onChange={(e) => {
            choose(e.currentTarget.files?.[0]);
            e.currentTarget.value = "";
          }}
        />
        {file && !dragging ? (
          <FileCheck key={file.name} size={24} class="animate-pop" />
        ) : (
          <FileUp size={24} class="text-muted-foreground" />
        )}
        {file ? (
          <>
            <span class="font-medium break-all">{file.name}</span>
            <span class="text-muted-foreground">{Math.ceil(file.size / 1024)} KB · tap to change</span>
          </>
        ) : (
          <>
            <span class="font-medium">{dragging ? "Drop the file here" : NO_FILE_PICKER ? "Drag a file here" : "Choose a file"}</span>
            <span class="text-muted-foreground">
              firmware.bin{!dragging && !NO_FILE_PICKER && <span class="hidden pointer-fine:inline"> · or drag it here</span>}
            </span>
          </>
        )}
      </label>
      {NO_FILE_PICKER && !file && (
        <p class="text-sm text-muted-foreground">
          This window can't open files. To choose one, open <b class="text-foreground">http://{location.host}</b> in
          Safari.
        </p>
      )}
      {error && <p class="text-sm text-destructive">{error}</p>}
      <Button disabled={!file} onClick={() => setAsking(true)}>
        Update
      </Button>
      <ConfirmDialog
        open={asking}
        title="Update the firmware?"
        text="Use only firmware made for this controller: if it doesn't work, it can be replaced only over USB. Don't turn off the controller during the update."
        action="Update"
        onConfirm={() => void start()}
        onClose={() => setAsking(false)}
      />
    </div>
  );
}
