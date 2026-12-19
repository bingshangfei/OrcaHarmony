# Clean-room provenance audit

Audit date: 2026-12-11

## Publication mapping

The public repository `bingshangfei/OrcaHarmony` publishes branch `main` as a single squash commit `b25395f6`, whose tree equals the audited candidate `7e1a8f6` of the orphan publication line described below. The commit hashes in this document (`03431b0`, `c46d06a`, `7e1a8f6`, `c702046`, `dc69c99`) refer to the local orphan and audit history and are intentionally not present in the public repository; the squash commit is the publication form of the same tree.

## Scope and method

This review covers the local branch `bingshangfei/rainbowfish` at `c702046f3254200a1c58a28d640d79e509422f8f` and its ancestor `dc69c99ab620bf0aa15c7b8d033190a1925f3cf7`. Both commits are treated only as a local behavioural reference. They are not parents of this publication line and their blobs are not imported.

The review used the Git path index, commit history, package manifests, embedded notice files, and read-only inspection of representative implementation files. It did not treat visual inspection as proof of independent authorship. Similarity was assessed by both file lineage and expression shape: imports, symbols, control flow, component trees, constants, styling, prose, and assets.

The new publication branch starts from an orphan root. The old tree contains 315 indexed paths at the audited tip. Counts below overlap where a path is both a document and a legal notice.

| Class | Audited paths | Source and notice status | Required disposition |
| --- | ---: | --- | --- |
| ArkTS application, protocol, RPC, session, storage, transport | 58 | OrcaNext implementation lineage; root project declared MIT. Some cryptographic code is vendored third-party work. | Do not reuse. Reimplement only from public wire behaviour and fresh tests. |
| ArkUI pages, components, UI models, themes | 59 | OrcaNext UI lineage; root project declared MIT. | Do not reuse component structure, model APIs, style tokens, layout trees, or visible wording. Build a new information architecture and state model. |
| SVG media and navigation icons | 62 | Mixed OrcaNext and Lucide-derived resources. The Lucide notice is included in the old tree. | Do not copy. Generate a new visual grammar and author every used symbol from that grammar. |
| Bot avatar images | 50 | Lovecast Inc. artwork with an MIT notice. | Exclude from this MVP. Any later use requires a separate provenance and licence decision. |
| Embedded terminal runtime | 8 | xterm.js and addon-fit, with MIT notices. | Exclude from this MVP. A later terminal feature must either retain the required notices or use an independently obtained implementation. |
| Screenshots and screen recordings | 16 | Product screenshots from OrcaNext and its rebranded descendant. | Exclude. New screenshots must be captured from the new package and source. |
| Documentation, README, attribution, agent guidance | 28 | Mixed project prose, product statements, protocol notes, and licence references. | Write new documentation from current evidence. Objective protocol facts may be checked independently; prose and document organization must not be transplanted. |
| Automated tests and fixtures | 27 | OrcaNext test lineage; dependencies include MIT, Apache-2.0, and Unlicense packages. | Do not reuse test code or fixtures. Create a separate state-machine, parser, transport, and UI-model suite. |
| Harmony push host adapter | 3 | OrcaNext host integration including an upstream patch. | Exclude from this MVP; no backend patch or push credential is part of the clean-room client. |
| Brand asset renderer | 1 | New renderer introduced in the audited rebrand commit. | Exclude. The new marks come from a separately recorded image-generation and local packaging process. |
| Build scaffolding and package metadata | 10 | Project-authored configuration with an MIT project declaration and old module layout. | Do not inherit. Create a new module tree and manifests for `app.orcaharmony.mobile`. |

The old path index contains no separate Apache-2.0 or Unlicense source licence beyond dependency metadata. The audited tree nevertheless contains the following distinct notice obligations, which the new line avoids by excluding the associated files:

- Lucide icon notice, including its MIT terms.
- Lovecast Inc. avatar artwork notice under MIT.
- xterm.js and addon-fit notices under MIT.
- noble-hashes notice under MIT.
- TweetNaCl notice under the Unlicense.

These notices are evidence about the old tree only. No third-party source text or artwork is copied into this initial clean-room root.

## What may carry forward

Only external, observable compatibility facts may inform a fresh implementation:

- Pairing URI scheme and decoding envelope.
- Pairing offer field meaning, validation constraints, and relay routing shape.
- E2EE handshake message types, version negotiation, transcript fields, and byte ordering.
- WebSocket request/response envelope and the small set of RPC method names needed by the MVP.
- Workspace and session identifiers are opaque values supplied by the desktop runtime.

These facts must be expressed through new interfaces, validation order, errors, comments, and tests. A compatible name is not evidence that the surrounding expression is independent.

## What must not carry forward

- Source files, translated files, renamed files, or mechanically transformed old code.
- Requirement, README, or protocol-document paragraphs and their sentence order.
- ArkUI component decomposition, page hierarchy, sheet patterns, navigation composition, responsive breakpoints, theme tokens, animation constants, or state enums.
- Icon paths, glyph geometry, avatar art, screenshots, brand marks, or generated marketing images.
- Old test names, fixture records, mock topology, and test helpers.

## Functional boundaries

The new client is organized around outcomes rather than the old page/file split.

| Boundary | Responsibility | MVP decision |
| --- | --- | --- |
| Pairing intake | Accept a pasted Orca pairing link or bare code; decode and validate a version-2 offer without contacting the host. | Included. Camera scanning is omitted because it needs a separate permission and scanner integration. |
| Secure link | Open a LAN WebSocket, complete a v2 handshake, authenticate the device, and expose an encrypted RPC connection. | Included for direct LAN only. Relay installation and resume routing remain explicit platform gaps. |
| Host catalogue | Keep non-secret host descriptors locally and remember which host was selected. | Included with local preferences. Device tokens are held only for the active session unless secure storage is implemented; the MVP does not pretend that this is secure persistence. |
| Workspace catalogue | Read the desktop repository/worktree catalogue after authentication. | Included. Creates, edits, archives, and GitHub status are outside MVP scope. |
| Conversation catalogue | Read worktrees as task contexts; an encrypted session tab feed can be observed without becoming a fake chat view. | Catalogue and status summaries are included. Full composer, attachments, tools, and terminal are deferred. |
| Platform services | Lifecycle, window sizing, and local preference storage. | Included at the minimum needed to launch and keep state consistent. |
| Presentation | A task-first home, pairing workspace, workspace shelf, session inspector, and about/privacy page. | Included with real empty/error/loading/disabled/pressed/focus state. |
| Test harness | Pure TypeScript protocol and state tests, plus a small ArkTS model seam for runtime builds. | Included. Compatibility is not claimed for any untested RPC family. |

The MVP success criterion is a genuine authenticated direct-LAN path from a pairing offer to a validated workspace list. If pairing or encryption fails, the UI reports a bounded, actionable error and never invents a successful connection. Direct chat submission and terminal control are intentionally not required for the first candidate because a partial, unverified implementation would be less honest and harder to clean-room.

## Compatibility contract

Compatibility is a behavioural contract, not a shared implementation:

1. Parse an `orca://pair` URI, preserving a legacy fragment and bare-code fallback.
2. Decode the stripped JSON payload, require version 2, and validate endpoint, device token, pinned desktop key, optional scope, and optional relay invitation before showing a host name.
3. Use Curve25519 key agreement. The default encrypted frame suite is XSalsa20-Poly1305 with independent direction counters. The v2 transcript binds protocol role and transport context.
4. Send the authentication token only inside the authenticated encrypted channel.
5. Treat a connection as ready only after an authenticated acknowledgement opens successfully. A transport being open is not a connection success.
6. Send JSON RPC requests with a per-connection identifier and the paired device token; accept a successful result only when the response identifier matches a live request.
7. Use `status.get` as the readiness probe and `repo.list`/`worktree.list` for the first catalogue. Missing capabilities produce a visible unsupported state.
8. Do not silently downgrade a connection that has previously negotiated v2. Unknown protocol versions fail closed.

The implementation must not reproduce upstream file names, class decomposition, comments, tests, or private helpers. Third-party crypto, if introduced, must come from an independently obtained package and retain its own notice. The current MVP preference is a system-backed crypto boundary where feasible; a final dependency decision must be recorded before release.

## Acceptance matrix

| ID | Property | Evidence | MVP gate |
| --- | --- | --- | --- |
| P1 | Pairing URI and malformed payloads are distinguished | independent parser tests | required |
| P2 | Expired relay invitations never initiate a relay connection | parser tests and typed result | required |
| P3 | Connection states cannot jump from loading to connected without authentication | reducer/state tests | required |
| P4 | Retry count and backoff are deterministic bounded code | timer policy tests | required |
| P5 | Unknown or mismatched RPC replies do not resolve a request | RPC correlation tests | required |
| T1 | Empty, error, loading, disabled, pressed, and focus presentations are represented by real state | UI-model tests and simulator screenshots | required |
| T2 | Home, pairing, workspace, session, and about paths have an obvious way back | simulator walkthrough | required |
| A1 | Package name, display name, vendor, and launch mark are OrcaHarmony values | manifest and generated resource checks | required |
| A2 | No old-history ancestor or imported old blob exists in the publication branch | `git rev-list`, `git log --all`, path/object checks | required |
| A3 | A fresh unsigned HAP builds with the specified toolchain | clean build log, path, size, SHA-256 | required |
| S1 | Screenshots are captured from this source rather than the old tree | capture timestamp and new-package metadata | required when an emulator is available |
| R1 | Residual legal and compatibility risks are stated without claiming a similarity percentage | release note and provenance review | required |

## Stated limitations and risk

- Clean-room provenance is supported by independent authorship records, a disjoint Git root, and asset generation records. It is not proof of legal non-infringement and no similarity percentage is claimed.
- Wire compatibility can force some protocol vocabulary to look alike. Those facts are visible in public protocol behaviour; the original application composition remains excluded.
- The first candidate targets direct LAN. Official Relay and secure credential storage are not implied by the UI until implemented and verified.
- Simulator or device evidence depends on a locally available emulator image and signing situation. An unavailable runtime must be reported as a checkpoint, not replaced with old screenshots.
- The alternative project licence and public release visibility remain owner decisions. This line stays local and unlicensed until that decision is recorded.

## Publication checks

Before any public publication:

1. Verify the orphan root has no parent and that this branch is not descended from any old branch.
2. Compare the full path list against the audited old path list and reject imported screenshots, fonts, avatars, terminal bundles, old icon names, and old source files.
3. Search all source blobs for embedded third-party notice text and ensure that every retained notice has a corresponding real third-party work.
4. Build the unsigned package from a clean checkout with the documented toolchain.
5. Capture current-source screenshots and record their hashes.
6. Obtain the owner's licence, repository visibility, and release decision before creating a remote, pushing, tagging, or publishing.

