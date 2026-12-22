import { useState } from "preact/hooks";
import type { InputHTMLAttributes } from "preact";
import { Eye, EyeOff } from "lucide-preact";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const MASK_WITH_CSS = CSS.supports("-webkit-text-security", "disc");

type Props = Pick<InputHTMLAttributes<HTMLInputElement>, "value" | "placeholder" | "maxLength" | "autoFocus" | "onInput">;

export function PasswordInput(props: Props) {
  const [show, setShow] = useState(false);

  return (
    <div class="relative">
      <Input
        {...props}
        type={(show || MASK_WITH_CSS ? "text" : "password") as "text"}
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellcheck={false}
        data-1p-ignore
        data-lpignore="true"
        class={cn("pr-11", !show && MASK_WITH_CSS && "[-webkit-text-security:disc]")}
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
  );
}
