import { useState } from "preact/hooks";
import { api } from "@/lib/api";
import { deviceNameError, LED_COUNT_MAX, ledCountError } from "@/lib/validate";
import { useSettings } from "@/hooks/useSettings";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SettingsForm } from "@/components/SettingsForm";

export function LedSettings({ onBack }: { onBack: () => void }) {
  const { config, setConfig, error, load } = useSettings(api.getLedConfig);
  const [draft, setDraft] = useState<{ name?: string; count?: string }>({});

  const name = draft.name ?? config?.deviceName ?? "";
  const count = draft.count ?? String(config?.countLed ?? "");
  const deviceName = name.trim();
  const nameChanged = deviceName !== config?.deviceName;
  const countChanged = count !== String(config?.countLed);
  const nameProblem = nameChanged && deviceNameError(deviceName);
  const countProblem = countChanged && ledCountError(count);

  async function save() {
    const changes = { ...(nameChanged && { deviceName }), ...(countChanged && { countLed: Number(count) }) };
    await api.updateLedConfig(changes);
    setConfig({ ...config!, ...changes });
    setDraft({});
  }

  async function reset() {
    await api.resetLedConfig();
    setDraft({});
    await load();
  }

  return (
    <SettingsForm
      loaded={!!config}
      loadError={error}
      dirty={nameChanged || countChanged}
      valid={!nameProblem && !countProblem}
      onRetry={load}
      onSave={save}
      onReset={reset}
      onBack={onBack}
    >
      <Field label="Device name" hint="Shown in Telegram." error={nameProblem}>
        <Input value={name} autoComplete="off" onInput={(e) => setDraft({ ...draft, name: e.currentTarget.value })} />
      </Field>
      <Field label="Number of LEDs" hint={`From 1 to ${LED_COUNT_MAX}.`} error={countProblem}>
        <Input
          value={count}
          inputMode="numeric"
          autoComplete="off"
          onInput={(e) => setDraft({ ...draft, count: e.currentTarget.value.trim() })}
        />
      </Field>
      <p class="flex justify-between text-sm text-muted-foreground">
        Data pin <span class="text-foreground">GPIO{config?.pin}</span>
      </p>
    </SettingsForm>
  );
}
