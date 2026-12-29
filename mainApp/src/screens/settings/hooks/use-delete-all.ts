import { useState } from "react";
import { deleteAllData } from "@/store/app-store";

/** Delete all data: asks first, then clears Lumvia's own data and reloads to Welcome. */
export function useDeleteAll() {
  const [confirmOpen, setConfirmOpen] = useState(false);
  return { confirmOpen, setConfirmOpen, ask: () => setConfirmOpen(true), confirm: deleteAllData };
}
