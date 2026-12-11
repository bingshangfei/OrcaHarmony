# Protocol boundary

OrcaHarmony implements a small, reviewed subset of the Orca mobile wire protocol. The purpose of this boundary is to keep end-to-end behaviour deterministic and testable while avoiding accidental dependence on another project's implementation structure.

## Normative facts used

- Pairing input is a case-insensitive `orca://pair` URI. A `code` query value is preferred; a fragment-only form and a bare value are accepted as compatibility fallbacks. The code is unpadded Base64URL JSON.
- A pairing offer has version `2`. The required mobile fields are a direct WebSocket endpoint, a device token, and a pinned 32-byte desktop public key. Optional fields include a paired device identity, a mobile/runtime scope, host descriptor, and relay invitation.
- A direct connection begins with `e2ee_hello`. Version 2 includes a client public key, 32-byte nonces, framing capabilities, and a context that binds the client and desktop roles plus the transport. The desktop answers `e2ee_ready`.
- The mobile side verifies the pinned key, the echoed client nonce, the desktop nonce, the v2 selection, and the context before deriving keys. Authentication is sent after encryption is active. No workspace request is sent before an authenticated acknowledgement is opened and validated.
- The default v2 cipher is XSalsa20-Poly1305 after Curve25519 key agreement. Each direction has an independent counter. Text and binary frames share that direction counter.
- The RPC envelope is JSON with a string request id, a method, optional parameters, and a success or error result keyed by that id. A transport connection is not a ready RPC connection.
- The initial capability probe is `status.get`. The initial catalogue reads are `repo.list` and `worktree.list`.

## Implementation policy

The parser is a pure module with explicit size limits and typed failures. The connection engine is a state machine with one owner for socket, handshake, authentication, readiness, retry, and shutdown. Retry limits, delays, and timeout values are constants in code; the model is not asked to decide them.

The first candidate supports only direct LAN and the default encrypted framing. A missing relay route, a scope mismatch, or an unsupported encryption selection is a visible unsupported condition. It must not fall back to an unencrypted connection or claim a connection is live based on socket opening alone.

A pair code is ephemeral input. The active token is not written into general preferences or logs. The candidate may keep a host name and endpoint for a future re-pairing flow, but it must label that no secure credential persistence is available yet.

## Version and compatibility rules

- Unknown offer versions fail closed.
- Malformed Base64, non-UTF-8 JSON, an invalid endpoint, an oversized token, or a bad pinned-key length produces a validation error and no socket.
- Once a device has negotiated v2, a legacy handshake is not an acceptable fallback.
- An RPC reply with an unknown, duplicate, or non-matching request id is rejected.
- A missing or negative capability result is shown as unsupported; a response is not synthesized.
- A disconnect during a write leaves delivery unknown. The UI reports that state rather than retrying an idempotency-unknown mutation automatically.

## Deferred surfaces

Relay credential provisioning and resume, structured chat history, composer delivery, terminal streams, browser streams, hosted pages, notifications, and push delivery are outside the first candidate. Their presence in public protocol descriptions does not imply support here.

