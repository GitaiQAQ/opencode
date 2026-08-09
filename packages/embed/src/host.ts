import type { Bootstrap } from "./bridge"

const form = document.getElementById("controls")
const frame = document.getElementById("panel")
const status = document.getElementById("status")

if (!(form instanceof HTMLFormElement)) throw new Error("Missing controls")
if (!(frame instanceof HTMLIFrameElement)) throw new Error("Missing panel")
if (!(status instanceof HTMLOutputElement)) throw new Error("Missing status")

let pending: Bootstrap | undefined

window.addEventListener("message", (event) => {
  if (event.source !== frame.contentWindow || event.origin !== location.origin) return
  if (!event.data || typeof event.data !== "object" || event.data.type !== "oc:ready") return
  if (!pending) return
  frame.contentWindow?.postMessage(pending, location.origin)
  status.value = `Opened ${pending.panel} for ${pending.session}`
})

form.addEventListener("submit", (event) => {
  event.preventDefault()
  const data = new FormData(form)
  const server = data.get("server")
  const session = data.get("session")
  const panel = data.get("panel")
  const password = data.get("password")
  if (typeof server !== "string" || typeof session !== "string") return
  if (panel !== "chat" && panel !== "diff" && panel !== "shell") return

  pending = {
    type: "oc:bootstrap",
    version: 1,
    server,
    session,
    panel,
    authToken: typeof password === "string" && password ? btoa(`opencode:${password}`) : undefined,
  }
  status.value = "Waiting for iframe…"
  frame.src = `/embed/${panel}?parent_origin=${encodeURIComponent(location.origin)}`
})
