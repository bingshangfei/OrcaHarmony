# OrcaHarmony

OrcaHarmony is a HarmonyOS NEXT companion being rebuilt from a clean publication root. It connects to a desktop Orca runtime through the runtime's mobile protocol, keeps the active connection visible, and presents workspaces as task contexts.

This repository currently contains an unsigned local candidate. It has no public-release licence decision, no remote publication history, and no claim of complete Orca mobile parity.

## Current vertical slice

- Parse an Orca pairing link locally.
- Open a direct-LAN encrypted connection and authenticate with the desktop.
- Read a validated desktop status and workspace catalogue.
- Present honest loading, empty, offline, and unsupported states.
- Keep direct-LAN and secure-storage limitations visible in the product.

Relay routing, camera pairing, chat submission, attachments, terminal control, browser control, push notifications, and automated-agent controls are not part of this first candidate.

## Build

The supported local toolchain is DevEco Studio 26.0.0.865 with HarmonyOS SDK 26.0.0.105 and API 26. The unsigned command-line build is documented in `docs/build-and-verification.md`. Commands are run with a module-level parallelism limit on the development machine.

```powershell
$env:DEVECO_SDK_HOME = '<DevEco Studio install dir>\sdk'
$env:JAVA_HOME = '<DevEco Studio install dir>\jbr'
& '<DevEco Studio install dir>\tools\ohpm\bin\ohpm.bat' install --all
& '<DevEco Studio install dir>\tools\hvigor\bin\hvigorw.bat' clean --no-daemon
& '<DevEco Studio install dir>\tools\hvigor\bin\hvigorw.bat' assembleHap --mode module -p product=default -p module=entry@default -p buildMode=debug --no-daemon --no-parallel
```

No signing material, pairing secret, token, or real user data belongs in this repository.

## Documents

- `docs/rewrite-provenance-audit.md` explains the clean-room boundary and acceptance evidence.
- `docs/protocol-boundary.md` records the separately implemented compatibility contract.
- `docs/brand/README.md` records the new mark directions and local generation process.
- The publication licence has not been selected yet: until the owner adds a `LICENSE`, **all rights are reserved** and no third-party use, distribution, or derivative work is licensed.
- `docs/build-and-verification.md` records the clean build, tests, HAP hash, and emulator evidence.
- `docs/contributing.md` records contribution rules and the AI-assistance disclosure for this line.
- `docs/feature-gap.md` lists the honest first-candidate limits.
- `docs/release-risk.md` records unresolved licence, provenance, and compatibility risks.

## Ownership and compatibility

The product interoperates with Orca but is not an official Orca product. Product names and marks from the old client and upstream desktop application are not reused as this project's identity. Any third-party code retained in a later revision will be documented with its own licence and origin.

