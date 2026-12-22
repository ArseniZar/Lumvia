import { useEffect, useState } from "preact/hooks";

export function useSettings<T>(fetchConfig: () => Promise<T>) {
  const [config, setConfig] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setError(null);
    try {
      setConfig(await fetchConfig());
    } catch (e) {
      setError((e as Error).message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  return { config, setConfig, error, load };
}
