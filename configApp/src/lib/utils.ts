export const cn = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(" ");

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

let flashTimer: ReturnType<typeof setTimeout>;

export function flashBeam(ok: boolean) {
  const card = document.querySelector<HTMLElement>(".beam");
  if (!card) return;
  card.dataset.tone = ok ? "ok" : "error";
  card.dataset.flash = "";
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => delete card.dataset.flash, 2000);
}
