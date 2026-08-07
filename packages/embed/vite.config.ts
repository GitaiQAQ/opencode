import { defineConfig } from "vite"
import app from "@opencode-ai/app/vite"

export default defineConfig({
  plugins: [app],
  server: {
    host: "0.0.0.0",
    allowedHosts: true,
    port: 4445,
  },
  build: {
    target: "esnext",
  },
})
