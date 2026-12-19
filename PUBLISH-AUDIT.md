# Publication audit

Snapshot method: the current 56-file allow-list was copied from the local candidate into a fresh standalone directory, followed by a new Git initialization, addition of the approved root `LICENSE`, and one root commit. No shared refs or earlier commit graph are inherited.

## Allow-list

The snapshot contains only:

- `AppScope/`, `entry/`, and `hvigor/` application and HarmonyOS build resources;
- `src/` independent protocol and lifecycle modules;
- `tests/` independent test code;
- `tools/` original brand generator;
- `docs/` public provenance, protocol, design, build, contribution, brand, and image-evidence documents;
- root package/build files, `README.md`, `THIRD_PARTY_NOTICES.md`, `LICENSE`, `LICENSE-UNLICENSE-TWEETNACL.txt`, and `.gitignore`.

The snapshot excludes local build output, installed dependencies, internal orchestration evidence, signing material, credentials, and non-public operational records.

## Export result

- Path count: 57 tracked files.
- Unclassified path count: 0.
- Branch: `main`.
- Commit count: exactly one root commit; the final hash is reported in the handoff.
- Author and committer: `OrcaHarmony Maintainer <maintainer@orcaharmony.invalid>`.
- Tags: none.
- Remotes: none.

## Constrained scan

All non-binary tracked files were scanned for absolute personal paths, real account/email values, token-shaped values, private-key blocks, certificate/signing filenames, pairing-code-shaped values, non-public orchestration and session identifiers, previous-project paths, and unrelated third-party asset names.

There are no secret-value findings in the snapshot. The protocol and test vocabulary intentionally contains field names such as `deviceToken`, `token`, and `secretKey`, plus a fictional test value `temporary-device-token`. These are API and test identifiers, not credentials; they were not rewritten to manufacture a zero-hit scan.

Binary image files are not text-scanned. The included images are the two original brand studies and one final emulator capture with recorded SHA-256 values, and none depicts a paired account, workspace, token, or pairing code.

## Build and test evidence

From this final documentation-only 56-file snapshot, independently executed:

- `npm ci` -> successful dependency install.
- `npm test` -> 21 tests, 21 passing, 0 failing.
- `ohpm install --all` -> successful.
- `hvigorw clean --no-daemon --no-parallel` -> BUILD SUCCESSFUL.
- `hvigorw assembleHap --mode module -p product=default -p module=entry@default -p buildMode=debug --no-daemon --no-parallel` -> BUILD SUCCESSFUL.

The functional and UI content is unchanged. The HAP produced from this final snapshot is:

- Path: `entry/build/default/outputs/default/entry-default-unsigned.hap`
- Size: 380901 bytes
- SHA-256: `1C2D65D80B4742DF647C14D04CFCC0249C4DEDC1709D797E12214E21C2780BF3`

The HAP is unsigned. Warnings concern optional Crypto Architecture capabilities, a conventional `app_name` declaration, and deliberately absent signing configuration.

## Licence

The application and original material are licensed under Apache-2.0, with the complete official text in root `LICENSE` and the copyright line `Copyright 2026 OrcaHarmony Maintainer.` TweetNaCl remains independently licensed under the Unlicense, with its complete notice retained in both the root and vendored locations.

## Unverified boundary

The automated suite tests protocol and presentation logic, not real desktop interoperability. Only a direct-LAN vertical slice is attempted. Real desktop pairing and authenticated catalogue reads remain unverified; physical-device crypto behavior, Relay, secure credential persistence, chat, terminal, files, browser, notifications, and automated-agent workflows are unimplemented or unverified.
