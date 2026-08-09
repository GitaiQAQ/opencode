export {}

declare global {
  interface ImportMetaEnv {
    readonly VITE_OPENCODE_CHANNEL: "dev" | "beta" | "prod"
  }
}
