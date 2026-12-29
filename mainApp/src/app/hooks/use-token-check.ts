import { useEffect } from "react";
import { isApiError } from "@/lib/telegram/errors";
import { getMe } from "@/lib/telegram/bot-api";
import { useAppStore } from "@/store/app-store";
import { clearNotice, showNotice } from "@/store/notice-store";

// Once per start (and after the token changes): a token revoked in @BotFather would make the app
// fail silently (the user's TODO), so say so. Network errors are left to the panel's own notices.
export function useTokenCheck() {
  const token = useAppStore((s) => s.bot?.token);
  useEffect(() => {
    if (!token) return;
    clearNotice("token");
    getMe(token).catch((err) => {
      if (isApiError(err, 401, 404))
        showNotice("token", { kind: "warn", text: "Bot token doesn't work · change it in Settings" });
    });
  }, [token]);
}
