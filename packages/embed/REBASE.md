# Upstream rebase procedure

The fork default branch is expected to contain a short patch series on top of `anomalyco/opencode:dev`. `.github/workflows/fork-rebase.yml` rebases that branch, validates the embed seam, and only then pushes the rebased history.

## Stable seam

Most fork-owned behavior lives in `packages/embed`. The intended upstream conflict surface is limited to:

- `packages/app/src/embed.tsx`: the public embed adapter.
- `packages/app/src/app.tsx`: the bare server-scoped Session route.
- `packages/app/src/index.css`: selected-panel isolation.
- `packages/app/src/pages/session.tsx`: explicit embedded state, panel mounting, and visibility.
- `packages/app/src/pages/session/session-side-panel.tsx`: responsive embedded Diff.
- `packages/app/src/pages/session/terminal-panel.tsx` and `terminal-panel-v2.tsx`: full-height embedded terminals.
- `packages/app/package.json`: the `./embed` export.

Do not import `packages/app/src/**` or `@opencode-ai/app/src/**` from `packages/embed`. If an upstream change breaks the package, adapt `packages/app/src/embed.tsx` instead of copying new internals into the embed package.

## Automated path

1. The workflow fetches `anomalyco/opencode:dev` as `upstream/dev`.
2. It rebases the configured fork branch onto that ref.
3. It installs the committed lockfile and runs App typecheck plus embed test, typecheck, and build.
4. It pushes with an exact `--force-with-lease`; concurrent branch changes are never overwritten.
5. A conflict or failed validation stops before push and leaves the fork branch unchanged.

A direct push to `embed` runs the same validation and then publishes. When the scheduled or manual workflow pushes a
rebased commit with `GITHUB_TOKEN`, GitHub does not recursively start another push-triggered run.

The maintained branch defaults to `embed`; set the repository variable `FORK_BRANCH` only if it changes. The branch must allow the repository `GITHUB_TOKEN` to update it. Run the workflow manually after resolving any conflict locally.

For a protected branch, enable Actions `contents: write` and explicitly allow the GitHub Actions actor to force-push or bypass the matching ruleset. A push made with `GITHUB_TOKEN` does not trigger other `push` workflows, so npm publication runs as a dependent job in this workflow after the validated force-with-lease push. Scheduled runs use the workflow from the repository's default branch, run at `03:17 UTC`, and can be delayed by GitHub; keep the workflow on the default branch even when `FORK_BRANCH` points elsewhere.

The publish job runs only when rebasing changes the branch SHA. A manual dispatch may set `force_publish=true` for the initial registry release. Its version is `<upstream version>-embed.<workflow run number>`, so a failed job rerun is idempotent while distinct changed rebases are monotonic.

`opencode-embed` uses npm Trusted Publishing rather than a long-lived `NPM_TOKEN`. Configure the package once at npmjs.com under **Settings → Trusted Publisher → GitHub Actions** with these exact, case-sensitive values:

- Organization or user: `GitaiQAQ`
- Repository: `opencode`
- Workflow filename: `fork-rebase.yml`
- Environment name: leave empty
- Allowed actions: `npm publish`

The publish job runs on a GitHub-hosted runner with `id-token: write`, Node 24, and npm 11.17.0. npm obtains a short-lived credential from GitHub OIDC and generates provenance automatically; do not restore `NODE_AUTH_TOKEN`, `NPM_TOKEN`, or an explicit provenance flag. After one successful OIDC release, set npm **Publishing access** to **Require two-factor authentication and disallow tokens**, then revoke any obsolete automation token.

GitHub automatically disables scheduled workflows in public repositories after 60 days without repository activity. Keep a separate failure/last-success monitor if unattended alignment is operationally important.

## Manual recovery

```bash
git remote add upstream https://github.com/anomalyco/opencode.git # once
git fetch origin dev
git fetch upstream dev
start="$(git rev-parse origin/dev)"
git checkout --detach "$start"
git rebase upstream/dev
bun install --frozen-lockfile
(cd packages/app && bun typecheck)
(cd packages/embed && bun test src && bun typecheck && bun run build)
git push --force-with-lease="refs/heads/dev:$start" origin HEAD:dev
```
