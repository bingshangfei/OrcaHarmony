# Build and verification record

Verification date: 2026-12-12

The final repeatable build was run from the standalone export at `C:/Users/MR/orca/workspaces/OrcaHarmony/cleanroom-standalone`, whose `.git` object store contains only this candidate.

## Toolchain

- DevEco Studio: 26.0.0.865
- HarmonyOS SDK: 26.0.0.105, API 26
- ArkTS/ArkUI: compiled with SDK `26.0.0.105`
- Emulator: `OrcaHarmonyPhone`, Pura X View, HarmonyOS 7.0.0.107 (API 26.0.0), x86_64
- Host display: 1320 x 2232 at 480 dpi

## Clean build

The build used the supplied `hvigorw.bat` with `--no-daemon --no-parallel`. The final sequence was `clean`, then `assembleHap`; both reported `BUILD SUCCESSFUL`.

Production path:

`entry/build/default/outputs/default/entry-default-unsigned.hap`

Final standalone-tree measurement:

- Size: 380901 bytes
- SHA-256: `A43C8E0EE64E46769B3CB7D8765F48527DE464F98ECCAEB1915F6E94206CFD0B`
- Signing: unsigned; no signing configuration was found

## Tests

`npm test` runs a separately authored Node test suite using `--experimental-strip-types`.

Result: 21 tests across 6 suites, 21 passing, 0 failing.

The suite checks:

- Pairing query, fragment, and bare-code forms.
- Limit, malformed JSON, unsupported version, endpoint credentials, invalid key, invalid scope, relay expiry, and runtime relay combinations.
- Connection state transition legality and bounded deterministic retry.
- RPC reply correlation, stream rejection, keepalive behaviour, expiry, and envelope generation.
- Presentation state and workspace selection.
- Local SHA-256 and RFC 5869 HKDF vectors.
- Secure transcript context binding and pinned-key validation.
- Bidirectional XSalsa20-Poly1305 frame counters, authenticated open, replay rejection, and Curve25519 precomputation.

Not covered by automated tests:

- HarmonyOS WebSocket lifecycle against a real desktop.
- Native Crypto Architecture random source on every device family.
- Deferred UI pages beyond the five source stages.
- Simulator interaction with a real pairing code or real workspace data.

## Simulator

The unsigned HAP installed successfully after clearing an older local candidate and started through `aa start -a EntryAbility -b app.orcaharmony.mobile`. A final install of the standalone HAP is recorded below after reinstallation.

Captured from this source package with `hdc shell snapshot_display`:

- `docs/screenshots/home.png` (1320 x 2232)
- `docs/screenshots/pairing.png` (1320 x 2232)
- `docs/screenshots/settings.png` (1320 x 2232)
- `docs/screenshots/home-primary.png` (pre-fix evidence)
- `docs/screenshots/home-bottom.png` (pre-fix scrolled evidence)

The root `Stack` now receives bottom padding and expands the bottom system safe area. The post-fix UI tree reports the home `Scroll` at `117..2094` and the last visible text ending at `1977`; no element exceeded the page boundary. Pairing and settings pages also rendered without a crash.

Workspace and session screenshots are not included. Producing them requires a real desktop pairing offer and a live desktop catalogue. No real pairing code, account, token, or user data was used. A `shelf` page exists in source and the transport path is wired to the authenticated `repo.list`/`worktree.list` calls, but end-to-end desktop evidence remains open.
