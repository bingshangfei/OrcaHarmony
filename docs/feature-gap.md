# Feature gap

This is a first clean-room candidate, not a parity release.

| Area | Candidate state | Gap |
| --- | --- | --- |
| Pairing code intake | Implemented parser and UI preview | Camera scanning is not implemented |
| Direct LAN | Native WebSocket plus E2EE v2 implementation | Not exercised against a real desktop in this run |
| Relay | Parsed and displayed as deferred | No relay dial, provisioning, or resume |
| Host persistence | In-memory candidate | No secure credential store; token is not saved |
| Status and catalogue | Wired to `status.get`, `repo.list`, `worktree.list` | Real desktop catalogue and workspace screenshot pending |
| Conversation | Source does not offer chat submission | History, composer, attachments, queue, tools, approvals |
| Terminal | Explicitly deferred | Streams, viewport, keyboard input, file transfer |
| Browser | Explicitly deferred | Embedded browser and host page control |
| Notifications | Explicitly deferred | Push, background recovery, notification routing |
| Settings/about | Implemented candidate page | Theme persistence and advanced diagnostics |
| Icons | Locally generated original paper-cut/porcelain artwork | Bitmap launcher icon already exported; future UI symbols must stay in this grammar |

No real data is synthesized into the workspace list. Empty, error, loading, disabled, and unpressed/pressed state paths are represented in the source model and UI.

