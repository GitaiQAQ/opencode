export type Panel = "chat" | "diff" | "shell"

export type Bootstrap = {
  type: "oc:bootstrap"
  version: 1
  server: string
  session: string
  panel: Panel
  authToken?: string
}

export type HostMessage =
  | Bootstrap
  | { type: "oc:set-session"; version: 1; session: string }
  | { type: "oc:set-theme"; version: 1; mode: "dark" | "light" | "system" }

export function normalizeParentOrigin(input: string | null) {
  if (!input || !URL.canParse(input)) return
  const url = new URL(input)
  if (url.protocol !== "http:" && url.protocol !== "https:") return
  return url.origin
}

export function decodeAuth(token: string | undefined) {
  if (!token) return
  const match = token.match(/^([A-Za-z0-9_-]+)(={0,2})$/)
  if (!match || match[1].length % 4 === 1) return
  const padding = (4 - (match[1].length % 4)) % 4
  if (match[2] && match[2].length !== padding) return
  const decoded = atob(
    match[1]
      .replace(/-/g, "+")
      .replace(/_/g, "/")
      .padEnd(match[1].length + padding, "="),
  )
  const separator = decoded.indexOf(":")
  if (separator === -1) return
  return { username: decoded.slice(0, separator) || "opencode", password: decoded.slice(separator + 1) }
}

export function isBootstrap(input: unknown): input is Bootstrap {
  if (!input || typeof input !== "object") return false
  const value = input as Record<string, unknown>
  return (
    value.type === "oc:bootstrap" &&
    value.version === 1 &&
    typeof value.server === "string" &&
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
  if (value.type === "oc:set-theme") return value.mode === "dark" || value.mode === "light" || value.mode === "system"
  return false
}
