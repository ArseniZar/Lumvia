import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // GitHub Pages serves the repo at /Lumvia/
  base: "/Lumvia/",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": new URL("./src", import.meta.url).pathname },
  },
  server: {
    host: true,
    port: 5173,
    // tunnels (ngrok etc.) for testing inside Telegram
    allowedHosts: true,
  },
});
