import { Ellipsis, Eye, EyeOff, KeyRound } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { MenuItem, Row } from "./layout";

export type TokenRowViewProps = {
  /** What to show: the whole token or the masked one. */
  text: string;
  shown: boolean;
  /** Copied as is. */
  token: string;
  onToggleShown: () => void;
  menuOpen: boolean;
  onMenuOpenChange: (open: boolean) => void;
  onChangeToken: () => void;
};

/** Token row: hidden token, eye, copy, ⋯ → Change token (same pattern as the room rows). */
export function TokenRowView({ text, shown, token, onToggleShown, menuOpen, onMenuOpenChange, onChangeToken }: TokenRowViewProps) {
  return (
    <Row>
      <span
        className={cn("min-w-0 flex-1 font-mono text-sm", shown ? "break-all" : "truncate tracking-wider")}
        aria-label={shown ? "Bot token" : "Bot token, hidden"}
      >
        {text}
      </span>
      <Button
        variant="ghost"
        size="icon"
        className="shrink-0 text-muted-foreground"
        onClick={onToggleShown}
        aria-label={shown ? "Hide token" : "Show token"}
        aria-pressed={shown}
        title={shown ? "Hide token" : "Show token"}
      >
        {shown ? <EyeOff /> : <Eye />}
      </Button>
      <CopyButton text={token} label="Copy token" />
      <Popover open={menuOpen} onOpenChange={onMenuOpenChange}>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon" className="shrink-0 text-muted-foreground" aria-label="Bot token: more">
            <Ellipsis />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" collisionPadding={16} className="w-44 gap-0 p-1">
          <MenuItem icon={<KeyRound />} onClick={onChangeToken}>
            Change token
          </MenuItem>
        </PopoverContent>
      </Popover>
    </Row>
  );
}
