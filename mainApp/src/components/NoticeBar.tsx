import { useEffect, useState } from "react";
import { Check, Clock, TriangleAlert, WifiOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNoticeStore, type Notice } from "@/store/notice-store";

const ICONS = { offline: WifiOff, wait: Clock, warn: TriangleAlert, ok: Check } as const;

/**
 * The current notices as small capsules at the top center (the user: not above the tab bar).
 * Not interactive; they go away by themselves when the problem is over.
 */
export function NoticeBar() {
  const notices = useNoticeStore((s) => s.notices);
  const list = Object.entries(notices);
  if (list.length === 0) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-20 flex flex-col items-center gap-2 px-4 lg:top-6"
    >
      {list.map(([key, notice]) => (
        <NoticePill key={key} notice={notice} />
      ))}
    </div>
  );
}

function NoticePill({ notice }: { notice: Notice }) {
  const Icon = ICONS[notice.kind];
  const left = useSecondsLeft(notice.until);
  return (
    <div
      className={cn(
        "flex max-w-full items-center gap-2 rounded-full bg-card/90 px-4 py-2 text-sm shadow-lg ring-1 ring-border backdrop-blur-md animate-in",
        notice.kind === "warn" ? "text-amber-500" : "text-foreground",
      )}
    >
      <Icon className="size-4 shrink-0" />
      <span className="truncate">
        {notice.text}
        {notice.kind === "wait" && left > 0 && ` · retrying in ${left} s`}
      </span>
    </div>
  );
}

function useSecondsLeft(until?: number) {
  const calc = () => (until ? Math.max(0, Math.ceil((until - Date.now()) / 1000)) : 0);
  const [left, setLeft] = useState(calc);
  useEffect(() => {
    if (!until) return;
    setLeft(calc());
    const t = setInterval(() => setLeft(calc()), 250);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [until]);
  return left;
}
