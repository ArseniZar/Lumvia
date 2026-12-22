import { useEffect, useState } from "preact/hooks";
import { CircleAlert } from "lucide-preact";
import { flashBeam } from "@/lib/utils";

const SHOW_MS = 5000;

let show: (text: string) => void = () => {};

export function showError(text: string) {
  flashBeam(false);
  show(text);
}

export function Toaster() {
  const [toast, setToast] = useState<{ text: string; id: number } | null>(null);

  useEffect(() => {
    show = (text) => setToast({ text, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), SHOW_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  if (!toast) return null;
  return (
    <div
      key={toast.id}
      role="alert"
      class="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-sm animate-toast items-start gap-3 rounded-lg border border-destructive/40 bg-card px-4 py-3 text-sm shadow-lg"
      onClick={() => setToast(null)}
    >
      <CircleAlert size={18} class="mt-px shrink-0 text-destructive" />
      {toast.text}
    </div>
  );
}
