import type { ComponentChildren } from "preact";
import { ChevronRight } from "lucide-preact";
import { Row } from "@/components/ui/row";

interface Props {
  icon: ComponentChildren;
  title: string;
  text: string;
  onClick: () => void;
}

export function MenuItem({ icon, title, text, onClick }: Props) {
  return (
    <li>
      <Row onClick={onClick}>
        {icon}
        <span class="min-w-0 flex-1">
          <span class="block">{title}</span>
          <span class="block truncate text-sm text-muted-foreground">{text}</span>
        </span>
        <ChevronRight size={16} class="-mr-1 shrink-0 text-muted-foreground" />
      </Row>
    </li>
  );
}
