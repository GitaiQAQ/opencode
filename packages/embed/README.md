# OpenCode Embed

The embed package exposes the Chat, Diff, and Shell session panels as iframe views while reusing the complete app provider tree.

Load `/embed/chat?parent_origin=https%3A%2F%2Fhost.example.com` (the path segment is informational), wait for `oc:ready`, then send:

```ts
frame.contentWindow?.postMessage(
  {
    type: "oc:bootstrap",
    version: 1,
    server: "https://opencode.example.com",
    directory: "/workspace/project",
    session: "ses_123",
    panel: "chat", // chat | diff | shell
    authToken: btoa("opencode:password"),
  },
  "https://embed.example.com",
)
```

The iframe validates both the sender origin and `window.parent`. Add the embed origin to the server CORS allowlist. In production, use a short-lived credential and configure the embed host with a restrictive `frame-ancestors` policy.

After bootstrap, the host can send `oc:set-session`, `oc:set-directory`, or `oc:set-theme` messages with `version: 1`.
