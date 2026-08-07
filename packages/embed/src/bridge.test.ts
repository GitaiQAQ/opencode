import { describe, expect, test } from "bun:test"
import { isBootstrap, isHostMessage } from "./bridge"

describe("embed bridge messages", () => {
  test("accepts a valid bootstrap", () => {
    expect(
      isBootstrap({
        type: "oc:bootstrap",
        version: 1,
        server: "http://localhost:4096",
        directory: "/workspace/project",
        session: "ses_123",
        panel: "chat",
      }),
    ).toBe(true)
  })

  test("rejects unknown panels and protocol versions", () => {
    expect(
      isBootstrap({
        type: "oc:bootstrap",
        version: 1,
        server: "http://localhost:4096",
        directory: "/workspace/project",
        session: "ses_123",
        panel: "settings",
      }),
    ).toBe(false)
    expect(isHostMessage({ type: "oc:set-session", version: 2, session: "ses_456" })).toBe(false)
  })

  test("accepts supported update messages", () => {
    expect(isHostMessage({ type: "oc:set-session", version: 1, session: "ses_456" })).toBe(true)
    expect(isHostMessage({ type: "oc:set-directory", version: 1, directory: "/workspace/next" })).toBe(true)
    expect(isHostMessage({ type: "oc:set-theme", version: 1, mode: "dark" })).toBe(true)
  })
})
