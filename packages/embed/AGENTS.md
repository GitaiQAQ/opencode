# Rebase agent instructions

This package is the fork-owned embed seam. Read the repository root `AGENTS.md` and
`packages/embed/REBASE.md` before changing files or rebasing history.

## Objective

Keep the fork rebased onto `anomalyco/opencode:dev` while preserving the embed
feature and keeping upstream conflict surface small.

- The upstream base is `refs/remotes/upstream/dev`.
- The target branch is `FORK_BRANCH`, or `embed` when no branch is configured.
- Treat `packages/embed/**` as fork-owned code.
- Treat the documented adapter files under `packages/app` in `REBASE.md` as the
  only expected upstream integration seam.

## Safety rules

- Never start a rebase with uncommitted work. Stop and report the worktree state.
- Never use `git reset --hard`, broad `git checkout`, or a force push without an
  exact `--force-with-lease` guard.
- Do not rewrite unrelated upstream changes to make a conflict disappear.
- Do not delete fork files because an upstream file is missing; preserve the fork
  behavior and adapt the smallest compatible boundary.
- If a conflict changes the public embed contract, stop after collecting the
  conflict and validation output instead of guessing.

## Conflict policy

1. Keep upstream changes for code outside the embed seam.
2. Preserve the fork-owned embed host, bridge, routing, and panel behavior.
3. For conflicts in `packages/app`, reapply only the adapter behavior described in
   `packages/embed/REBASE.md`; do not copy App internals into the embed package.
4. Keep the Web Cascade theme additive and non-TUI: preserve
   `packages/ui/src/theme/themes/cascade.json`, the Web preload default, and the
   embed entry/host styling. Do not add Cascade changes to `packages/tui`.
5. Prefer a small compatibility patch over a broad refactor. Record any manual
   conflict decision in the final rebase report.

## Validation after rebase

Run each command from its package directory, not from the repository root:

```bash
(cd packages/app && bun typecheck)
(cd packages/embed && bun test src && bun typecheck && bun run build)
git diff --check
```

The rebase is not complete if any command fails, if the embed build omits the
theme preload script, or if the iframe no longer reaches the bare session route.

## Automated push

In CI, pin the remote fork tip before rebasing and push only with:

```bash
git push --force-with-lease="refs/heads/$FORK_BRANCH:$FORK_REMOTE_SHA" \
  "https://x-access-token:$GITHUB_TOKEN@github.com/$GITHUB_REPOSITORY.git" \
  "HEAD:refs/heads/$FORK_BRANCH"
```

If the remote tip changed, validation failed, or conflict resolution is
ambiguous, stop without pushing and report the exact branch, commit, and failed
step.

## Fork distribution

The npm registry release adapter is fork-owned. Preserve these files
during a rebase unless the upstream implementation provides an equivalent
boundary:

- `script/embed-version.ts`
- `script/publish-embed-npm.ts`
- `.github/workflows/fork-rebase.yml`
- `FORK_DISTRIBUTION.md`

The registry publisher exposes only the prebuilt Web assets as `opencode-embed`.
It must not build, bundle, or publish an OpenCode executable or platform package.
OpenCode is an external server dependency supplied by the official distribution;
do not invoke the upstream OpenCode package publisher or rename upstream workspace
packages as part of this flow.
