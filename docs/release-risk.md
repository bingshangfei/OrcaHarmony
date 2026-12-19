# Release risk and decision points

## Stop conditions

Publication status update (2026-12-19): the candidate is now published as the public repository `bingshangfei/OrcaHarmony` (branch `main`, single squash commit `b25395f6`), while the licence decision is still open. Interim position: **all rights reserved**; the absence of a `LICENSE` means no third-party use, distribution, or derivative work is licensed, and the owner must still select the replacement licence, release identity, and whether any third-party dependency wording needs counsel review before granting any licence or accepting external contributions.

## Provenance

The audited source branch `c702046` and its ancestor `dc69c99` are excluded from the orphan publication tree. The new branch's root commit is `03431b0`. The initial root contains the audit, protocol boundary, README, and `.gitignore`; subsequent implementation is an independent worktree.

The initial audit recorded 315 indexed paths in the old tree, including OrcaNext code, 62 SVGs, 50 avatars, 16 screenshots, xterm resources, and vendor notices. None of those legacy paths are copied here. New artwork is produced by `tools/render_brand.py`, with source files and hashes in `docs/brand/`.

The retained TweetNaCl package is Unlicense and comes from the npm tarball inspected during this task. It is not the old vendored copy. Its source is vendored only to make the ArkTS package self-contained; its complete notice is retained in `entry/src/main/ets/vendor/tweetnacl/LICENSE.txt` and `LICENSE-UNLICENSE-TWEETNACL.txt`.

The local SHA-256 and HKDF implementation is newly authored for this candidate and checked against standard vectors. No `@noble/hashes` MIT dependency is retained after the correction during this task.

## Legal and technical residual risk

- Clean-room process evidence is not a legal opinion and cannot prove non-infringement.
- Wire protocol compatibility may necessarily use similar field names, URI syntax, message types, and byte layouts. Those are treated as observable protocol facts, not copied implementation expression.
- Standard HarmonyOS build scaffolding is necessarily similar: the root `hvigorfile.ts`, module `entry/hvigorfile.ts`, small `build-profile.json5` target lists, and package manifest shape use the SDK's conventional property names and task exports. The implementation and resource tree are new; a reviewer should treat these boilerplate-shaped configuration lines as a low, documented convention risk rather than as proof of originality.
- A legal reviewer should assess trademark use, the absence of a project licence, and the treatment of any future third-party notice if this repository is made public.
- The current UI has a first-release information architecture, but it has not been compared professionally against every old screen. Similarity risk is stated by scope and provenance, not by an unsupported percentage claim.
- The direct connection uses a browser-compatible NaCl package in an ArkTS package. It compiles, but real desktop interoperability and physical-device random/crypto support remain unverified.
- Relay, secure credential storage, chat, terminal, browser, and notifications are intentionally absent. Their absence must stay visible in the product and release notes.
- The candidate HAP is unsigned and has only emulator evidence. It has not been tested on a user phone.

## Required before publication

1. Owner selects the licence and provides it as the project licence.
2. Owner confirms repository visibility and exact push scope.
3. A real desktop pairing test records successful authenticated LAN status and a catalogue read without publishing secrets or user data.
4. A clean clone repeats the build and tests, and the resulting HAP hash is recorded.
5. Screenshots for workspace and session are captured with approved non-sensitive demo data, or the public release explicitly omits those visual claims.
6. Provenance and dependency notices are reviewed against the final source tree.
