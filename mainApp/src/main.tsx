import { initMiniApp, isTelegram } from "@/lib/telegram/mini-app";
import { initStableHeight } from "@/lib/stable-height";
import "@/styles/globals.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";
import { createAppRouter } from "@/app/router";

// `pnpm dev:mock`: fake Telegram, no bot or devices needed. Statically false in other modes,
// so the mock is dropped from production builds.
if (import.meta.env.MODE === "mock") await import("@/lib/mock/telegram");

// Telegram first (only when opened from it): its script reads the launch params from the URL hash,
// then the hash goes back to the router, which is created after that.
await initMiniApp();
// Telegram only (the user: works well there; in Safari it shifted the page, so browsers keep 100dvh)
if (isTelegram) initStableHeight();
const router = createAppRouter();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
