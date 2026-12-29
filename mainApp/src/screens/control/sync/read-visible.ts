// Reads device replies only while the page is visible (the user): a copy in the background
// (another tab, the Mini App minimized, the phone in a pocket) would take the replies away from
// the copy in use, since one bot has one update queue. No React.
import type { Reply } from "@/lib/protocol/device-messages";
import { isApiError } from "@/lib/telegram/errors";
import { readReplies } from "@/lib/telegram/replies";
import { clearNotice } from "@/store/notice-store";
import { reportError, waitLeft } from "./send-queue";

/** After the page shows again (phone unlocked), network errors are retried without the
 * "No internet" notice for this long. */
const WAKE_GRACE_MS = 4_000;

type Options = {
  token: string;
  onReply: (reply: Reply, roomId: number) => void;
  /** The page showed again and old replies are skipped: ask what may have changed meanwhile. */
  onResume: () => void;
  /** The page hid: nobody reads the answers until it shows again. */
  onHide: () => void;
};

/** Starts reading (if the page is visible) and returns the stop. */
export function readWhileVisible({ token, onReply, onResume, onHide }: Options) {
  let ctrl: AbortController | null = null;

  const start = (resumed: boolean) => {
    if (ctrl) return;
    const own = new AbortController();
    ctrl = own;
    // right after the phone is unlocked the network may need a moment: retry quietly at first
    const quietUntil = Date.now() + WAKE_GRACE_MS;
    void readReplies({
      token,
      signal: own.signal,
      onReady: () => {
        if (resumed) onResume();
      },
      onReply: (reply, roomId) => void onReply(reply, roomId),
      onError: (err) => {
        if (isApiError(err, 0) && Date.now() < quietUntil) return 1000;
        reportError(err);
      },
      onOk: () => clearNotice("offline"),
      pause: waitLeft,
    }).catch(() => {});
  };
  const stop = () => {
    ctrl?.abort();
    ctrl = null;
  };
  const onVisibility = () => {
    if (document.visibilityState === "visible") return start(true);
    stop();
    onHide();
  };

  document.addEventListener("visibilitychange", onVisibility);
  if (document.visibilityState === "visible") start(false);
  return () => {
    document.removeEventListener("visibilitychange", onVisibility);
    stop();
  };
}
