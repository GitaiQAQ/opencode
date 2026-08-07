export type Panel = "chat" | "diff" | "shell"

export type Bootstrap = {
  type: "oc:bootstrap"
  version: 1
  server: string
  directory: string
  session: string
  panel: Panel
  authToken?: string
}

export type HostMessage =
  | Bootstrap
  | { type: "oc:set-session"; version: 1; session: string }
  | { type: "oc:set-directory"; version: 1; directory: string }
  | { type: "oc:set-theme"; version: 1; mode: "dark" | "light" | "system" }

export function isBootstrap(input: unknown): input is Bootstrap {
  if (!input || typeof input !== "object") return false
  const value = input as Record<string, unknown>
  return (
    value.type === "oc:bootstrap" &&
    value.version === 1 &&
    typeof value.server === "string" &&
    typeof value.directory === "string" &&
    typeof value.session === "string" &&
    (value.panel === "chat" || value.panel === "diff" || value.panel === "shell") &&
    (value.authToken === undefined || typeof value.authToken === "string")
  )
}

export function isHostMessage(input: unknown): input is HostMessage {
  if (isBootstrap(input)) return true
  if (!input || typeof input !== "object") return false
  const value = input as Record<string, unknown>
  if (value.version !== 1 || typeof value.type !== "string") return false
  if (value.type === "oc:set-session") return typeof value.session === "string"
  if (value.type === "oc:set-directory") return typeof value.directory === "string"
  if (value.type === "oc:set-theme") return value.mode === "dark" || value.mode === "light" || value.mode === "system"
  return false
}
