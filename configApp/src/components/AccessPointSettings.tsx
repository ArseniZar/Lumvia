import { useState } from "preact/hooks";
import { api, UnreachableError } from "@/lib/api";
import { AP_PASSWORD_MAX, apPasswordError, nameError } from "@/lib/validate";
import { useSettings } from "@/hooks/useSettings";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Reconnect } from "@/components/Reconnect";
import { SettingsForm } from "@/components/SettingsForm";

type Draft = { apSsid?: string; password?: string; repeat?: string };

export function AccessPointSettings({ onBack, onMenu }: { onBack: () => void; onMenu: () => void }) {
  const { config, error, load } = useSettings(api.getNetworkConfig);
  const [draft, setDraft] = useState<Draft>({});
  const [reconnect, setReconnect] = useState(false);

  const { password = "", repeat = "" } = draft;
  const apSsid = draft.apSsid ?? config?.apSsid ?? "";

  const nameChanged = apSsid !== config?.apSsid;
  const dirty = nameChanged || !!password;

  const nameProblem = nameChanged && nameError(apSsid);
  const passwordProblem = !!password && apPasswordError(password);

  const edit = (key: keyof Draft) => (e: { currentTarget: HTMLInputElement }) => {
    const value = e.currentTarget.value;
    setDraft({ ...draft, [key]: value, ...(key === "password" && !value && { repeat: "" }) });
  };

  async function save() {
    try {
      await api.updateNetworkConfig({ ...(nameChanged && { apSsid }), ...(password && { apPassword: password }) });
    } catch (e) {
      if (!(e instanceof UnreachableError)) throw e;
    }
    setReconnect(true);
  }

  if (reconnect) return <Reconnect ssid={apSsid} onMenu={onMenu} />;

  return (
    <SettingsForm
      loaded={!!config}
      loadError={error}
      dirty={dirty}
      valid={!nameProblem && !passwordProblem && password === repeat}
      confirm={{
        title: "Restart the access point?",
        text: "Saving restarts the access point. Your phone will disconnect and you'll need to join it again.",
      }}
      backLabel="Network"
      onRetry={load}
      onSave={save}
      onBack={onBack}
    >
      <Field label="Access point name" error={nameProblem}>
        <Input value={apSsid} autoComplete="off" autoCapitalize="off" autoCorrect="off" onInput={edit("apSsid")} />
      </Field>
      <Field label="New password" hint="Leave empty to keep the current one." error={passwordProblem}>
        <PasswordInput value={password} maxLength={AP_PASSWORD_MAX} onInput={edit("password")} />
      </Field>
      {password && (
        <Field label="Repeat password" error={repeat && repeat !== password && "Passwords don't match."}>
          <PasswordInput value={repeat} maxLength={AP_PASSWORD_MAX} onInput={edit("repeat")} />
        </Field>
      )}
    </SettingsForm>
  );
}
