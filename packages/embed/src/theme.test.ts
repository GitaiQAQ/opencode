import { describe, expect, test } from "bun:test"

describe("embed theme", () => {
  test("uses the Cascade base text color", async () => {
    const html = await Bun.file(new URL("../index.html", import.meta.url)).text()

    expect(html).toContain("bg-v2-background-bg-deep text-v2-text-text-base")
  })

  test("maps legacy chat colors to Cascade semantic tokens", async () => {
    const theme = await Bun.file(new URL("../../ui/src/theme/themes/cascade.json", import.meta.url)).json()

    expect(theme.dark.overrides).toMatchObject({
      "text-diff-add-base": "var(--v2-state-fg-success)",
      "text-diff-delete-base": "var(--v2-state-fg-danger)",
      "icon-critical-base": "var(--v2-state-fg-danger)",
      "icon-diff-add-base": "var(--v2-state-fg-success)",
      "icon-diff-delete-base": "var(--v2-state-fg-danger)",
      "icon-diff-modified-base": "var(--v2-state-fg-warning)",
    })
  })

  test("uses the Cascade panel surface inside the host", async () => {
    const css = await Bun.file(new URL("./theme.css", import.meta.url)).text()

    expect(css).toContain('--v2-background-bg-deep: #1e232b !important')
    expect(css).toContain('--v2-background-bg-base: #1e232b !important')
    expect(css).toContain('--v2-background-bg-layer-01: #1a1f26 !important')
  })
})
