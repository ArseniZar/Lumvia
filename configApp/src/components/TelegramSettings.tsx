import { useState } from "preact/hooks";
import { api } from "@/lib/api";
import { telegramTokenError } from "@/lib/validate";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SettingsForm } from "@/components/SettingsForm";

export function TelegramSettings({ onBack }: { onBack: () => void }) {
  const [draft, setDraft] = useState("");
  const token = draft.trim();
  const problem = !!token && telegramTokenError(token);

  async function save() {
    await api.updateTelegramConfig({ token });
    setDraft("");
  }

  return (
    <SettingsForm
      loaded
      loadError={null}
      dirty={!!token}
      valid={!problem}
      onRetry={() => {}}
      onSave={save}
      onReset={api.resetTelegramConfig}
      onBack={onBack}
    >
      <Field
        label="New bot token"
        hint="Get it from @BotFather in Telegram. The saved token is never shown; enter a new one to replace it."
        error={problem}
      >
        <Input
          value={draft}
          placeholder="1234567890:AAE..."
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellcheck={false}
          data-1p-ignore
          data-lpignore="true"
          data-form-type="other"
          class="font-mono"
          onInput={(e) => setDraft(e.currentTarget.value)}
        />
      </Field>
    </SettingsForm>
  );
}
