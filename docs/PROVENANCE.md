# Provenance and compatibility boundary

This snapshot contains an independently implemented HarmonyOS client and original visual assets. It is not a mirror of any private development history. The public Git history is intentionally one root commit created with the neutral project-maintainer identity `OrcaHarmony Maintainer <maintainer@orcaharmony.invalid>`.

The code implements a small compatibility layer from observable wire behavior. That layer covers the pairing URI and offer envelope, the v2 encrypted handshake and frame layout, and the request/response envelope for the RPC methods used by this vertical slice. These are compatibility facts, not a statement of official affiliation, endorsement, or complete feature parity. Desktop protocol behavior may change without notice.

The application includes no third-party UI icon library, historical screenshots, or external visual asset set. The two mark studies and the launcher assets are produced locally by the original generator in `tools/render_brand.py`, with recorded hashes in `docs/brand/hashes.json`.

## Third-party material

This snapshot includes TweetNaCl 1.0.3 for Curve25519 and XSalsa20-Poly1305 primitives. It is obtained from its independent npm distribution and remains available under the Unlicense. The complete notice is retained at:

- root `LICENSE-UNLICENSE-TWEETNACL.txt`;
- `entry/src/main/ets/vendor/tweetnacl/LICENSE.txt`.

No other third-party source or visual asset is intentionally included. The application code and original material are licensed under Apache-2.0, recorded in root `LICENSE`; TweetNaCl remains under the Unlicense and the two complete notices above are preserved.

## Limits

This engineering record is not a legal opinion or a similarity percentage claim. A release maintainer should review the final tree, preserve independently required notices, and seek advice where needed.
