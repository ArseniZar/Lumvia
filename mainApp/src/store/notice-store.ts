import { create } from "zustand";

/**
 * Short status notices for things the user should know about while using the panel (the user:
 * no internet, too many requests…), shown by NoticeBar. Keyed, so the same problem is shown
 * once and cleared when it's over.
 */
export type Notice = {
  text: string;
  /** "wait": a countdown to `until` is appended (rate limit). */
  kind: "offline" | "wait" | "warn" | "ok";
  until?: number;
};

type NoticeState = {
  notices: Record<string, Notice>;
  show: (key: string, notice: Notice) => void;
  clear: (key: string) => void;
};

export const useNoticeStore = create<NoticeState>()((set) => ({
  notices: {},
  show: (key, notice) =>
    set((s) => {
      const old = s.notices[key];
      if (old && old.text === notice.text && old.until === notice.until && old.kind === notice.kind) return s;
      return { notices: { ...s.notices, [key]: notice } };
    }),
  clear: (key) =>
    set((s) => {
      if (!(key in s.notices)) return s;
      const { [key]: _, ...rest } = s.notices;
      return { notices: rest };
    }),
}));

export const showNotice = (key: string, notice: Notice) => useNoticeStore.getState().show(key, notice);
export const clearNotice = (key: string) => useNoticeStore.getState().clear(key);
