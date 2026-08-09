#!/usr/bin/env bun

import { $ } from "bun"
import { mkdtemp, readdir, rm, stat } from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import semver from "semver"

const root = path.resolve(import.meta.dir, "..")
const version = process.env.OPENCODE_VERSION?.trim()
const repository = process.env.GITHUB_REPOSITORY?.trim() || "GitaiQAQ/opencode"
const packageName = "opencode-embed"
const dryRun = process.argv.includes("--dry-run")
const skipBuild = process.argv.includes("--skip-build")
const keep = process.argv.includes("--keep")
const source = path.join(root, "packages/embed")
const staging = await mkdtemp(path.join(os.tmpdir(), "opencode-embed-npm-"))
const manifestPath = path.join(source, "package.json")
const manifestText = await Bun.file(manifestPath).text()
const manifest: unknown = JSON.parse(manifestText)

if (!version || !semver.valid(version) || !/-embed\.\d+$/.test(version)) {
  throw new Error(`OPENCODE_VERSION must be an embed release version: ${version ?? "<missing>"}`)
}
if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository)) throw new Error(`Invalid repository: ${repository}`)

try {
  if (!skipBuild) await $`bun run build`.cwd(source)

  const required = ["index.html", "host.html", "assets"]
  const missing = (
    await Promise.all(
      required.map(async (file) => ({
        file,
        exists: await stat(path.join(source, "dist", file))
          .then(() => true)
          .catch(() => false),
      })),
    )
  )
    .filter((item) => !item.exists)
    .map((item) => item.file)
  if (missing.length > 0) throw new Error(`Embed build is incomplete; missing dist/${missing.join(", dist/")}`)

  if (!isPackageManifest(manifest) || manifest.name !== packageName) {
    throw new Error(`Expected ${manifestPath} to describe ${packageName}`)
  }
  manifest.version = version
  manifest.repository.url = `https://github.com/${repository}.git`
  manifest.homepage = `https://github.com/${repository}/tree/embed/packages/embed`
  await Bun.write(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)
  await $`bun pm pack --destination ${staging}`.cwd(source)
  const tarballs = (await readdir(staging)).filter((file) => file.endsWith(".tgz"))
  if (tarballs.length !== 1) throw new Error(`Expected one packed tarball, found ${tarballs.length}`)
  const tarball = path.join(staging, tarballs[0])

  await assertVersionAdvances(packageName, version)
  if (await packageVersion(packageName, version)) {
    console.log(`already published ${packageName}@${version}`)
  } else if (dryRun) {
    await $`npm publish --dry-run --access public --tag latest ${tarball}`
    console.log(`prepared ${packageName}@${version}`)
  } else {
    await $`npm publish --access public --tag latest ${tarball}`
  }
} finally {
  await Bun.write(manifestPath, manifestText)
  if (keep) console.log(`kept staging directory: ${staging}`)
  if (!keep) await rm(staging, { recursive: true, force: true })
}

async function packageVersion(name: string, target: string): Promise<string | undefined> {
  const result = await $`npm view ${name}@${target} version --json`.nothrow().quiet()
  if (result.exitCode !== 0) return undefined
  const value: unknown = JSON.parse(result.stdout.toString())
  return typeof value === "string" ? value : undefined
}

async function assertVersionAdvances(name: string, next: string) {
  const current = await packageVersion(name, "latest")
  if (!current || current === next) return
  if (!semver.gt(next, current)) throw new Error(`Refusing to move ${name}@latest backward: ${current} -> ${next}`)
}

function isPackageManifest(input: unknown): input is {
  name: string
  version: string
  repository: { url: string }
  homepage: string
} {
  if (!input || typeof input !== "object") return false
  if (!("repository" in input) || !input.repository || typeof input.repository !== "object") return false
  return (
    "name" in input &&
    typeof input.name === "string" &&
    "version" in input &&
    typeof input.version === "string" &&
    "url" in input.repository &&
    typeof input.repository.url === "string" &&
    "homepage" in input &&
    typeof input.homepage === "string"
  )
}
