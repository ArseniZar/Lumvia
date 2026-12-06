import { useState } from "preact/hooks";
import { ArrowLeft, Eye, EyeOff, Lock, LockOpen } from "lucide-preact";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { FIELD_MAX_LEN, isValidPassword } from "@/lib/wifi";

// iOS offers "Strong Password" on a lone type=password field. A CSS-masked text field avoids it.
const MASK_WITH_CSS = CSS.supports("-webkit-text-security", "disc");

interface Props {
  /** Absent = manual entry. */
  ssid?: string;
  secured: boolean;
  onSubmit: (ssid: string, password: string) => void;
  onBack: () => void;
}

export function NetworkForm({ ssid: knownSsid, secured, onSubmit, onBack }: Props) {
  const [ssid, setSsid] = useState(knownSsid ?? "");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);

  const manual = knownSsid === undefined;
  const valid = ssid.trim().length > 0 && isValidPassword(password, secured, manual);

  return (
    <form
      class="flex animate-in flex-col gap-4 p-4 pt-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onSubmit(ssid.trim(), password);
      }}
    >
      <Button type="button" variant="ghost" class="-ml-2 self-start px-2 text-muted-foreground" onClick={onBack}>
        <ArrowLeft size={18} /> Networks
      </Button>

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
        <Input
          placeholder="Network name (SSID)"
          value={ssid}
          maxLength={FIELD_MAX_LEN}
          autoFocus
          autoCapitalize="off"
          autoCorrect="off"
          onInput={(e) => setSsid(e.currentTarget.value)}
        />
      )}
      {secured && (
        <div class="relative">
          <Input
            type={(show || MASK_WITH_CSS ? "text" : "password") as "text"}
            placeholder={manual ? "Password (empty if open)" : "Password"}
            value={password}
            maxLength={FIELD_MAX_LEN}
            autoFocus={!manual}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellcheck={false}
            data-1p-ignore
            data-lpignore="true"
            class={cn("pr-11", !show && MASK_WITH_CSS && "[-webkit-text-security:disc]")}
            onInput={(e) => setPassword(e.currentTarget.value)}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            class="absolute top-1 right-1 text-muted-foreground"
            aria-label={show ? "Hide password" : "Show password"}
            onClick={() => setShow(!show)}
          >
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </Button>
        </div>
      )}
      <Button type="submit" disabled={!valid}>
        Connect
      </Button>
    </form>
  );
}
