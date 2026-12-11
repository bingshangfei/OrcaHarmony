# OrcaHarmony

OrcaHarmony is an independently implemented, unofficial HarmonyOS NEXT client experiment for reaching a desktop Orca workspace over a direct local network connection. It is a vertical slice: pair by pasted code, authenticate an encrypted LAN session, verify the desktop, and read a workspace catalogue.

This is not an official Orca client and is not production-ready. Desktop Orca protocol details can change, the current client implements only direct LAN, and its secure credential persistence, chat, terminal, browser, notification, and Relay workflows are not implemented. Do not treat it as a replacement for the desktop application.

## Status

- Direct LAN pairing and E2EE v2 protocol code are implemented and compile for HarmonyOS API 26.
- The first candidate was tested on a HarmonyOS emulator. Real desktop interoperability and physical-device behavior remain unverified.
- The automated suite covers protocol and presentation logic; it does not prove desktop end-to-end interoperability.
- The HAP is unsigned. A user must provide their own compatible development signing setup for device installation.
- The application and original material are licensed under Apache-2.0; the root `LICENSE` records that choice. The complete Unlicense notice for TweetNaCl is included separately.
- No remote repository, release, or tag is associated with this snapshot.

## What the vertical slice contains

- Pasting or parsing an Orca pairing URI or bare pairing payload.
- Validation of the desktop endpoint, pinned key, scope, and optional relay invitation.
- A native WebSocket connection to a direct LAN endpoint.
- E2EE v2 handshake, authenticated credential exchange, secure request counters, and RPC correlation.
- `status.get`, `repo.list`, and `worktree.list` after authenticated readiness.
- Original app artwork and a small ArkUI interface for home, pairing, workspace catalogue, workspace detail, and about/settings information.

## Not implemented or not verified

Relay routing, secure storage of the pairing credential, camera scanning, chat history and sending, terminal control, file browsing, embedded browser control, notifications, and automated-agent workflows are deferred. Direct LAN has not been exercised against a live desktop in this workspace. No real pairing code, token, account, or user data is included.

## Requirements

- DevEco Studio 26.0.0.865 or a compatible toolchain with HarmonyOS SDK 26.0.0.105 and API 26.
- Node.js 22.15 or newer for the independent protocol tests.
- A HarmonyOS emulator or a developer-signed build for runtime testing.

Set the SDK path in your environment. The commands below assume `ohpm` and `hvigorw` are available on `PATH`; substitute your local toolchain paths if they are not.

```powershell
$env:DEVECO_SDK_HOME = '<path-to-your-HarmonyOS-SDK>'
$env:JAVA_HOME = '<path-to-your-JBR>'
ohpm install --all
hvigorw clean --no-daemon --no-parallel
hvigorw assembleHap --mode module -p product=default -p module=entry@default -p buildMode=debug --no-daemon --no-parallel
```

The expected unsigned artifact location is `entry/build/default/outputs/default/entry-default-unsigned.hap`. Build output and signing material are ignored by Git.

Run the independent tests from the repository root:

```powershell
npm ci
npm test
```

## Project identity

The HarmonyOS bundle identity is `app.orcaharmony.mobile`, display name **OrcaHarmony**, and vendor **OrcaHarmony**. Compatibility is attempted against observable desktop wire behavior; no official affiliation or endorsement is claimed.

## AI assistance

This candidate was developed with substantial AI-agent assistance. A human maintainer owns the product intent, acceptance criteria, and release decisions; agents implemented and reviewed much of the source and documentation. This disclosure should remain with public distributions of the project.

## Third-party material

TweetNaCl 1.0.3 is included for Curve25519 and XSalsa20-Poly1305 primitives under the Unlicense. Its complete notice is in `LICENSE-UNLICENSE-TWEETNACL.txt` and in the vendored source directory. See `THIRD_PARTY_NOTICES.md` for the separate third-party record.

The project's own application and artwork are licensed under Apache-2.0, except for TweetNaCl, which remains under the Unlicense. Respect the separate third-party notice; it grants permissions independently of the project licence.
