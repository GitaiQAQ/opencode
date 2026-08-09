# OpenCode Embed distribution

The fork publishes the `packages/embed` workspace directly as `opencode-embed`. Bun packs the production build from
`packages/embed/dist` and resolves workspace/catalog protocols in the packed manifest. The package has no runtime
dependencies, CLI, install script, or platform binaries. The workflow does not build or publish OpenCode itself and
does not publish any upstream workspace package.

OpenCode remains a separate server dependency. Install and run the official `opencode-ai` distribution, then provide
that server URL to the iframe in `oc:bootstrap.server`.

## Version policy

Every release has the form `<upstream version>-embed.<GitHub workflow run number>`, for example
`1.18.15-embed.237`.

- The base version comes from `packages/opencode/package.json` after rebase, preserving upstream lineage.
- The workflow run number is repository-controlled, monotonic, and unchanged when a failed run is retried.
- Scheduled runs publish only when the validated rebase changes the branch SHA.
- A direct push to `embed` validates and publishes automatically, including a Codex-authored rebase.
- The publisher refuses to move the npm `latest` tag to a lower SemVer.
- Published packages are immutable. A retry skips the release when that exact version already exists.

## Automated release after rebase

`.github/workflows/fork-rebase.yml` performs the complete transaction:

1. Pin and rebase the `embed` branch onto `anomalyco/opencode:dev`.
2. Validate the App/embed seam and push with an exact force-with-lease guard.
3. Generate the embed version from the rebased upstream package version and `GITHUB_RUN_NUMBER`.
4. Build `packages/embed` and publish its static assets as `opencode-embed`.

Pushing `embed` triggers this transaction immediately. Scheduled runs remain the unattended upstream sync path, and
manual dispatch remains available for recovery or an idempotent first release.

A rebase conflict, validation failure, concurrent branch update, build failure, or npm failure prevents later steps from
claiming success. An unchanged scheduled rebase produces no release.

GitHub currently treats `dev` as this repository's default branch, and scheduled workflows are loaded only from the
default branch. Keep `.github/workflows/fork-rebase.yml` synchronized to `dev`; the release scripts themselves live on
the rebased `embed` branch and are loaded after checkout.

## npm trusted publishing

The workflow uses npm trusted publishing with GitHub OIDC and requests only `contents: read` plus `id-token: write` in
the publish job. The package already exists, so configure its publisher once at npmjs.com under
**Packages → opencode-embed → Settings → Trusted Publisher → GitHub Actions**:

- GitHub owner: `GitaiQAQ`
- Repository: `opencode`
- Workflow filename: `fork-rebase.yml`
- Environment: empty
- Allowed action: `npm publish`

The repository and workflow filename are case-sensitive in npm settings. The package manifests use
`https://github.com/GitaiQAQ/opencode.git` so provenance points at this fork. No npm write token or explicit provenance
flag is present in the workflow: npm exchanges the GitHub OIDC identity for a short-lived publish credential and
generates provenance automatically. After the first successful OIDC release, set **Publishing access** to
**Require two-factor authentication and disallow tokens**, then revoke any obsolete automation token.

## Manual dry run

Build first, or reuse a complete `packages/embed/dist`, then pack the workspace and inspect it without publishing:

```bash
GITHUB_RUN_NUMBER=237 bun script/embed-version.ts
OPENCODE_VERSION=1.18.15-embed.237 bun script/publish-embed-npm.ts --dry-run --skip-build
```

Add `--keep` when the staged package directory and packed tarball are needed for a clean-consumer install test.

## Consume

```bash
npm install opencode-embed
# Deploy node_modules/opencode-embed/dist at the root of the embed origin.

npm install --global opencode-ai
opencode serve --port 4096 --cors https://embed.example.com
```

The embed host sends the official server URL during the iframe bootstrap. Installing `opencode-embed` never creates an
`opencode` or `opencode-embed` command, so it cannot conflict with an existing OpenCode installation.
