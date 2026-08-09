import { describe, expect, test } from "bun:test"
import { decodeAuth, isBootstrap, isHostMessage, normalizeParentOrigin } from "./bridge"

describe("embed bridge messages", () => {
  test("normalizes an allowed parent origin", () => {
    expect(normalizeParentOrigin("https://host.example.com/path")).toBe("https://host.example.com")
    expect(normalizeParentOrigin("javascript:alert(1)")).toBeUndefined()
  })

  test("accepts a valid bootstrap", () => {
    expect(
      isBootstrap({
        type: "oc:bootstrap",
        version: 1,
        server: "http://localhost:4096",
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
        session: "ses_123",
        panel: "settings",
      }),
    ).toBe(false)
    expect(isHostMessage({ type: "oc:set-session", version: 2, session: "ses_456" })).toBe(false)
  })

  test("accepts supported update messages", () => {
    expect(isHostMessage({ type: "oc:set-session", version: 1, session: "ses_456" })).toBe(true)
    expect(isHostMessage({ type: "oc:set-theme", version: 1, mode: "dark" })).toBe(true)
    expect(isHostMessage({ type: "oc:set-directory", version: 1, directory: "/workspace/next" })).toBe(false)
  })

  test("decodes valid auth and rejects malformed padding", () => {
    expect(decodeAuth("b3BlbmNvZGU6c2VjcmV0")).toEqual({ username: "opencode", password: "secret" })
    expect(decodeAuth("OnNlY3JldA==")).toEqual({ username: "opencode", password: "secret" })
    expect(decodeAuth("A=")).toBeUndefined()
    expect(decodeAuth("A==")).toBeUndefined()
    expect(decodeAuth("AAAA=")).toBeUndefined()
  })
})
