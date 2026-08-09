#!/usr/bin/env bun

import semver from "semver"

export function createEmbedVersion(upstreamVersion: string, runNumber: string) {
  const upstream = semver.parse(upstreamVersion)
  if (!upstream || upstream.prerelease.length > 0 || upstream.build.length > 0) {
    throw new Error(`Upstream version must be a stable SemVer: ${upstreamVersion}`)
  }
  if (!/^[1-9]\d*$/.test(runNumber)) throw new Error(`GitHub run number must be a positive integer: ${runNumber}`)
  return `${upstream.major}.${upstream.minor}.${upstream.patch}-embed.${runNumber}`
}

if (import.meta.main) {
  const upstream = await Bun.file(new URL("../packages/opencode/package.json", import.meta.url)).json()
  if (typeof upstream.version !== "string") throw new Error("packages/opencode/package.json has no version")
  const version = createEmbedVersion(upstream.version, process.env.GITHUB_RUN_NUMBER ?? "")
  console.log(version)
  if (process.argv.includes("--github-output")) {
    if (!process.env.GITHUB_OUTPUT) throw new Error("GITHUB_OUTPUT is required with --github-output")
    await Bun.write(process.env.GITHUB_OUTPUT, `version=${version}\n`, { createPath: true })
  }
}
