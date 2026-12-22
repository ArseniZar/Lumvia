import { useState } from "preact/hooks";
import { api } from "@/lib/api";
import { mdnsError } from "@/lib/validate";
import { useSettings } from "@/hooks/useSettings";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SettingsForm } from "@/components/SettingsForm";

export function MdnsSettings({ onBack }: { onBack: () => void }) {
  const { config, setConfig, error, load } = useSettings(api.getNetworkConfig);
  const [draft, setDraft] = useState<string | null>(null);

  const mdnsName = draft ?? config?.mdnsName ?? "";
  const changed = mdnsName !== config?.mdnsName;
  const problem = changed && mdnsError(mdnsName);

  async function save() {
    await api.updateNetworkConfig({ mdnsName });
    setConfig({ ...config!, mdnsName });
    setDraft(null);
  }

  return (
    <SettingsForm
      loaded={!!config}
      loadError={error}
      dirty={changed}
      valid={!problem}
      backLabel="Network"
      onRetry={load}
      onSave={save}
      onBack={onBack}
    >
      <Field label="Name" hint={`The controller's address will be ${mdnsName}.local`} error={problem}>
        <Input
          value={mdnsName}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          onInput={(e) => setDraft(e.currentTarget.value.toLowerCase())}
        />
      </Field>
    </SettingsForm>
  );
}
