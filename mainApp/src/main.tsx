import { initMiniApp } from "@/lib/telegram/mini-app";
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
const router = createAppRouter();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
