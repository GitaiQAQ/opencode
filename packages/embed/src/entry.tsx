import "@opencode-ai/app/index.css"
import {
  AppBaseProviders,
  AppInterface,
  createBrowserDraftStore,
  type Platform,
  PlatformProvider,
  ServerConnection,
  useTheme,
} from "@opencode-ai/app/embed"
import { base64Encode } from "@opencode-ai/core/util/encode"
import { render } from "solid-js/web"
import { createEffect, createSignal, Match, onCleanup, onMount, type ParentProps, Show, Switch } from "solid-js"
import { isBootstrap, isHostMessage, type Bootstrap } from "./bridge"

const query = new URLSearchParams(location.search)
const parentOrigin = query.get("parent_origin")
const [config, setConfig] = createSignal<Bootstrap>()
const [error, setError] = createSignal<string>()
const [themeMode, setThemeMode] = createSignal<"dark" | "light" | "system">()

const decodeAuth = (token: string | undefined) => {
  if (!token) return
  if (!/^[A-Za-z0-9_-]+={0,2}$/.test(token) || token.length % 4 === 1) return
  const decoded = atob(
    token
      .replace(/-/g, "+")
      .replace(/_/g, "/")
      .padEnd(Math.ceil(token.length / 4) * 4, "="),
  )
  const separator = decoded.indexOf(":")
  if (separator === -1) return
  return { username: decoded.slice(0, separator) || "opencode", password: decoded.slice(separator + 1) }
}

const serverURL = (value: string) => {
  if (!URL.canParse(value)) return
  const url = new URL(value)
  if (url.protocol !== "http:" && url.protocol !== "https:") return
  return url.toString().replace(/\/$/, "")
}

const route = (value: Pick<Bootstrap, "directory" | "session" | "panel">) =>
  `/${base64Encode(value.directory)}/session/${encodeURIComponent(value.session)}?embed_panel=${value.panel}`

const navigate = (value: Pick<Bootstrap, "directory" | "session" | "panel">) => {
  history.replaceState(null, "", route(value))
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

function Embed() {
  onMount(() => {
    if (!parentOrigin || !URL.canParse(parentOrigin)) {
      setError("Missing or invalid parent_origin")
      return
    }

    const listener = (event: MessageEvent) => {
      if (event.source !== window.parent || event.origin !== parentOrigin || !isHostMessage(event.data)) return
      if (isBootstrap(event.data)) {
        if (config()) return
        const server = serverURL(event.data.server)
        if (!server) {
          setError("Invalid server URL")
          return
        }
        const next = { ...event.data, server }
        setConfig(next)
        navigate(next)
        return
      }

      const current = config()
      if (!current) return
      if (event.data.type === "oc:set-theme") {
        setThemeMode(event.data.mode)
        return
      }
      const next = {
        ...current,
        directory: event.data.type === "oc:set-directory" ? event.data.directory : current.directory,
        session: event.data.type === "oc:set-session" ? event.data.session : current.session,
      }
      setConfig(next)
      navigate(next)
    }

    window.addEventListener("message", listener)
    window.parent.postMessage({ type: "oc:ready", version: 1 }, parentOrigin)
    onCleanup(() => window.removeEventListener("message", listener))
  })

  return (
    <Switch>
      <Match when={error()}>{(message) => <main class="p-4 text-text-critical">{message()}</main>}</Match>
      <Match when={config()}>
        {(value) => {
          const auth = decodeAuth(value().authToken)
          const server: ServerConnection.Http = {
            type: "http",
            authToken: !!auth,
            http: { url: value().server.replace(/\/+$/, ""), ...auth },
          }
          return (
            <PlatformProvider value={platform}>
              <AppBaseProviders>
                <ThemeBridge>
                  <AppInterface
                    defaultServer={ServerConnection.Key.make(value().server)}
                    canonicalLocalServer={ServerConnection.key(server)}
                    servers={[server]}
                    disableHealthCheck
                    bare
                  />
                </ThemeBridge>
              </AppBaseProviders>
            </PlatformProvider>
          )
        }}
      </Match>
      <Match when={true}>
        <Show when={parentOrigin}>
          <main class="p-4 text-text-weak">Waiting for host…</main>
        </Show>
      </Match>
    </Switch>
  )
}

function ThemeBridge(props: ParentProps) {
  const theme = useTheme()
  createEffect(() => {
    const mode = themeMode()
    if (mode) theme.setColorScheme(mode)
  })
  return props.children
}

const root = document.getElementById("root")
if (!(root instanceof HTMLElement)) throw new Error("Missing root element")
render(() => <Embed />, root)
