import { describe, expect, test } from "bun:test"
import { createEmbedVersion } from "./embed-version"

describe("createEmbedVersion", () => {
  test("keeps the upstream version and appends the workflow run", () => {
    expect(createEmbedVersion("1.18.14", "237")).toBe("1.18.14-embed.237")
  })

  test("rejects unstable upstream versions", () => {
    expect(() => createEmbedVersion("1.19.0-beta.1", "237")).toThrow("stable SemVer")
  })

  test("rejects missing, zero, and non-numeric workflow runs", () => {
    expect(() => createEmbedVersion("1.18.14", "")).toThrow("positive integer")
    expect(() => createEmbedVersion("1.18.14", "0")).toThrow("positive integer")
    expect(() => createEmbedVersion("1.18.14", "12.3")).toThrow("positive integer")
  })
})
