import { base64Encode } from "@opencode-ai/core/util/encode"
import { createEffect, type ParentProps } from "solid-js"
import { AppBaseProviders, AppInterface } from "./app"
import { type Platform, PlatformProvider } from "./context/platform"
import { ServerConnection } from "./context/server"
import { createBrowserDraftStore } from "./utils/draft-store"
import { useTheme } from "@opencode-ai/ui/theme/context"

export type EmbeddedPanel = "chat" | "diff" | "shell"

export type EmbeddedSessionRoute = {
  server: string
  session: string
  panel: EmbeddedPanel
}

export type EmbeddedConnection = {
  server: string
  username?: string
  password?: string
  theme?: "dark" | "light" | "system"
}

export function navigateEmbeddedSession(value: EmbeddedSessionRoute) {
  history.replaceState(
    null,
    "",
    `/server/${base64Encode(value.server)}/session/${encodeURIComponent(value.session)}?embed_panel=${value.panel}`,
  )
  window.dispatchEvent(new PopStateEvent("popstate"))
}

const platform: Platform = {
  platform: "web",
  draftStore: createBrowserDraftStore(),
  openExternal(value) {
    if (!URL.canParse(value)) return
    const url = new URL(value)
    if (url.protocol !== "http:" && url.protocol !== "https:" && url.protocol !== "mailto:") return
    window.open(url.href, "_blank", "noopener,noreferrer")
  },
  restart: async () => window.location.reload(),
  notify: async () => {},
}

export function EmbeddedSessionApp(props: EmbeddedConnection) {
  const server: ServerConnection.Http = {
    type: "http",
    authToken: !!props.username || !!props.password,
    http: {
      url: props.server,
      username: props.username,
      password: props.password,
    },
  }

  return (
    <PlatformProvider value={platform}>
      <AppBaseProviders>
        <EmbeddedTheme mode={props.theme}>
          <AppInterface defaultServer={ServerConnection.key(server)} servers={[server]} disableHealthCheck bare />
        </EmbeddedTheme>
      </AppBaseProviders>
    </PlatformProvider>
  )
}

function EmbeddedTheme(props: ParentProps<{ mode?: "dark" | "light" | "system" }>) {
  const theme = useTheme()
  createEffect(() => {
    if (props.mode) theme.setColorScheme(props.mode)
  })
  return props.children
}
