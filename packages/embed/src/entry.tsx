import "@opencode-ai/app/index.css"
import "./theme.css"
import { EmbeddedSessionApp, navigateEmbeddedSession } from "@opencode-ai/app/embed"
import { render } from "solid-js/web"
import { createSignal, Match, onCleanup, onMount, Show, Switch } from "solid-js"
import { decodeAuth, isBootstrap, isHostMessage, normalizeParentOrigin, type Bootstrap } from "./bridge"

const query = new URLSearchParams(location.search)
const parentOrigin = normalizeParentOrigin(query.get("parent_origin"))
const [config, setConfig] = createSignal<Bootstrap>()
const [error, setError] = createSignal<string>()
const [themeMode, setThemeMode] = createSignal<"dark" | "light" | "system">()

const serverURL = (value: string) => {
  if (!URL.canParse(value)) return
  const url = new URL(value)
  if (url.protocol !== "http:" && url.protocol !== "https:") return
  return url.toString().replace(/\/$/, "")
}

function Embed() {
  onMount(() => {
    if (!parentOrigin) {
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
        navigateEmbeddedSession(next)
        setConfig(next)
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
        session: event.data.type === "oc:set-session" ? event.data.session : current.session,
      }
      navigateEmbeddedSession(next)
      setConfig(next)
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
          return (
            <EmbeddedSessionApp
              server={value().server}
              username={auth?.username}
              password={auth?.password}
              theme={themeMode()}
            />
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

const root = document.getElementById("root")
if (!(root instanceof HTMLElement)) throw new Error("Missing root element")
render(() => <Embed />, root)
