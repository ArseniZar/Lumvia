import { useState } from "react";
import { errorText } from "@/lib/telegram/errors";

/**
 * In-place rename of a name: what the row shows while editing and what its keys and buttons do.
 * Empty or unchanged = cancel. `submit` gets the trimmed name; what it throws is shown under the row
 * (`errorText`) (validation or the server's answer). Enter, ✓ and blur all save; Escape
 * cancels.
 */
export function useRename({ current, submit }: { current: string; submit: (name: string) => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = () => {
    setError(null);
    setDraft(current);
    setEditing(true);
  };

  const save = async () => {
    if (!editing || saving) return;
    const name = draft.trim();
    if (!name || name === current) return setEditing(false);
    setSaving(true);
    try {
      await submit(name);
      setError(null);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
      setEditing(false);
    }
  };

  return { editing, draft, saving, error, start, change: setDraft, save, cancel: () => setEditing(false) };
}
