# Rebase procedure

1. Merge `upstream/dev`.
2. Inspect changes to `packages/app/src/app.tsx`, `packages/app/src/pages/session.tsx`, and the session providers.
3. Keep `packages/app/src/embed.ts` as the only public adapter consumed by this package.
4. Do not import `packages/app/src/**` or `@opencode-ai/app/src/**` from `packages/embed`.
5. Run `bun typecheck`, `bun test src`, and `bun run build` from this directory.
6. Smoke-test Chat, Diff, and Shell bootstrap, session switching, CORS, and the PTY WebSocket flow.
