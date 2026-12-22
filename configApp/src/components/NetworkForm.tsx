import { useState } from "preact/hooks";
import { Lock, LockOpen } from "lucide-preact";
import { BackButton } from "@/components/ui/back-button";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { nameError, WIFI_PASSWORD_MAX, wifiPasswordError } from "@/lib/validate";

interface Props {
  ssid?: string;
  secured: boolean;
  onSubmit: (ssid: string, password: string) => void;
  onBack: () => void;
}

export function NetworkForm({ ssid: knownSsid, secured, onSubmit, onBack }: Props) {
  const [ssid, setSsid] = useState(knownSsid ?? "");
  const [password, setPassword] = useState("");

  const manual = knownSsid === undefined;
  const ssidProblem = nameError(ssid);
  const passwordProblem = secured && !(manual && !password) ? wifiPasswordError(password) : null;
  const valid = !ssidProblem && !passwordProblem;

  return (
    <form
      class="flex animate-in flex-col gap-4 p-4 pt-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onSubmit(ssid, password);
      }}
    >
      <BackButton label="Networks" onClick={onBack} />

      <div class="space-y-1">
        <h2 class="text-lg font-semibold break-all">{manual ? "Other network" : knownSsid}</h2>
        <p class="flex items-center gap-1.5 text-sm text-muted-foreground">
          {manual ? (
            "Enter the network name and password."
          ) : secured ? (
            <><Lock size={14} /> Enter the password</>
          ) : (
            <><LockOpen size={14} /> Open network, no password needed</>
          )}
        </p>
      </div>

      {manual && (
        <Field error={ssid && ssidProblem}>
          <Input
            placeholder="Network name (SSID)"
            value={ssid}
            autoFocus
            autoCapitalize="off"
            autoCorrect="off"
            onInput={(e) => setSsid(e.currentTarget.value)}
          />
        </Field>
      )}
      {secured && (
        <Field error={password.length >= 8 && passwordProblem}>
          <PasswordInput
            placeholder={manual ? "Password (empty if open)" : "Password"}
            value={password}
            maxLength={WIFI_PASSWORD_MAX}
            autoFocus={!manual}
            onInput={(e) => setPassword(e.currentTarget.value)}
          />
        </Field>
      )}
      <Button type="submit" disabled={!valid}>
        Connect
      </Button>
    </form>
  );
}
