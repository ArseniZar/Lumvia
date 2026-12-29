import { useState } from "react";
import { errorText } from "@/lib/telegram/errors";

/**
 * One async action of a screen (check a token, add a room…): `pending` while it runs, `error`
 * as the text to show. `run` returns the result, or undefined if it failed (the error is set).
 * Every screen uses this instead of its own try/catch/finally.
 */
export function useRequest(byCode?: Partial<Record<number, string>>) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async <T,>(action: () => Promise<T>): Promise<T | undefined> => {
    setPending(true);
    setError(null);
    try {
      return await action();
    } catch (err) {
      setError(errorText(err, byCode));
      return undefined;
    } finally {
      setPending(false);
    }
  };

  return { pending, error, setError, clearError: () => setError(null), run };
}
