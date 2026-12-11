# Implemented protocol boundary

This snapshot implements a narrow, reviewed direct-LAN contract. It is intentionally not a claim that every desk runtime version or deployment will interoperate.

## Flow

1. Read a pairing URI or bare Base64URL payload.
2. Validate a version-2 offer, direct WebSocket endpoint, device credential, pinned 32-byte desktop key, scope, and optional relay invitation.
3. Open a direct LAN WebSocket and start the v2 encrypted hello.
4. Check the echoed client nonce, pinned desktop key, desktop nonce, selection, and transport context.
5. Derive the session material and authenticate the device only inside the encrypted channel.
6. Treat the link as live only after authentication succeeds and `status.get` returns a valid runtime status.
7. Read `repo.list` and `worktree.list` to create a real workspace catalogue.

The secure framing uses direction-specific counters and XSalsa20-Poly1305. The local SHA-256/HKDF implementation is checked with standard vectors. Request replies must correlate with a waiting identifier; a keepalive is not a completion.

## Explicitly deferred

Relay dial and resume, secure credential persistence, camera QR scanning, chat streaming and mutation, terminal streams, browser streams, push notifications, and hosted pages are outside this candidate. There is no synthetic success path for those capabilities.

