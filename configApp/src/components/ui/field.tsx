import type { ComponentChildren } from "preact";

interface Props {
  label?: string;
  hint?: string;
  error?: string | null | false;
  children: ComponentChildren;
}

export function Field({ label, hint, error, children }: Props) {
  return (
    <label class="flex flex-col gap-1.5">
      {label && <span class="text-sm font-medium">{label}</span>}
      {children}
      {error ? (
        <span class="text-sm text-destructive">{error}</span>
      ) : (
        hint && <span class="text-sm text-muted-foreground">{hint}</span>
      )}
    </label>
  );
}
