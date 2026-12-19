# Final evidence

Standalone candidate:

- Path: a standalone Git export outside this repository (local path intentionally omitted)
- Branch: `cleanroom/orcaharmony-v1`
- Root commit: `c46d06af202d5cda0874972f612377309f7552ae`
- Candidate commit: `7e1a8f6`

Commands:

```text
git rev-list --max-parents=0 HEAD
c46d06af202d5cda0874972f612377309f7552ae

git branch --all
* cleanroom/orcaharmony-v1

git tag
(no output)

git rev-list --all --objects | Select-String 'OrcaNext|lucide|bot-avatars|docs/screenshots/orcaharmony|xterm'
(no match)
```

Tests: `npm test` -> 21 pass, 0 fail.

Clean build:

- `hvigorw clean --no-daemon --no-parallel` -> BUILD SUCCESSFUL
- `hvigorw assembleHap ... --no-daemon --no-parallel` -> BUILD SUCCESSFUL
- HAP: `entry/build/default/outputs/default/entry-default-unsigned.hap`
- Size: 380901 bytes
- SHA-256: `A43C8E0EE64E46769B3CB7D8765F48527DE464F98ECCAEB1915F6E94206CFD0B`

Final standalone HAP installation succeeded on `127.0.0.1:5555`; `aa start` succeeded and the app PID was observed. `docs/screenshots/standalone-final.jpg` was then captured from the running standalone package.

Screenshots are current-source simulator captures. They cover home, pairing, settings/about, and the final standalone install. Workspace/session captures are omitted because no non-sensitive desktop pairing offer was available, and the candidate must not fabricate a successful catalogue.
