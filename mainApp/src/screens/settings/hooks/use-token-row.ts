import { useState } from "react";
import { useNavigate } from "react-router";
import { FROM_SETTINGS } from "@/app/back";
import { VT } from "@/lib/nav-transition";
import { useAppStore } from "@/store/app-store";

/** The token as shown in Settings: hidden, last 4 characters visible. */
export const maskToken = (token: string) => `••••••••${token.slice(-4)}`;

/** Token row: masked or whole (the eye; the user), copy, ⋯ → Change token. */
export function useTokenRow() {
  const navigate = useNavigate();
  const token = useAppStore((s) => s.bot!.token);
  const [shown, setShown] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  return {
    token,
    shown,
    text: shown ? token : maskToken(token),
    toggleShown: () => setShown((v) => !v),
    menuOpen,
    setMenuOpen,
    changeToken: () => {
      setMenuOpen(false);
      navigate("/setup/token", { ...VT, state: FROM_SETTINGS });
    },
  };
}
