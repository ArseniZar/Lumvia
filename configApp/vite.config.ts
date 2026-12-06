import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { preact } from "@preact/preset-vite";

export default defineConfig(({ mode }) => ({
  plugins: [tailwindcss(), preact(), viteSingleFile({ removeViteModuleLoader: true })],
  resolve: {
    alias: { "@": new URL("./src", import.meta.url).pathname },
  },
  server: {
    host: true,
    port: 5173,
    allowedHosts: true,
  },
  define: {
    // In dev the page talks to the real controller's access point; in production it's same-origin.
    __API_URL__: JSON.stringify(mode === "development" ? "http://192.168.4.1" : ""),
  },
}));
