import { defineConfig } from "vite"
import app from "@opencode-ai/app/vite"
import { fileURLToPath } from "node:url"

export default defineConfig({
  plugins: [app],
  publicDir: fileURLToPath(new URL("../app/public", import.meta.url)),
  server: {
    host: "0.0.0.0",
    allowedHosts: true,
    port: 4445,
  },
  build: {
    target: "esnext",
    rollupOptions: {
      input: {
        embed: fileURLToPath(new URL("./index.html", import.meta.url)),
        host: fileURLToPath(new URL("./host.html", import.meta.url)),
      },
    },
  },
})
