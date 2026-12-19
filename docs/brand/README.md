# Original brand studies

These two marks were authored from the same new flat paper-cut visual grammar.
Neither drawing nor the export script uses a historical client asset or a
third-party icon library. The chosen app asset is generated locally from the
source drawing, not traced from a screenshot.

## Direction A: folded beacon

A paper landscape folds upward into a small coral light. It communicates direction
without using a rocket, a literal animal, or a stock terminal glyph.

## Direction B: porcelain notch

A quiet ceramic slab carries one carved path and a coral seal. Its geometry is denser
and more product-like, with a recognizable small-size silhouette.

Direction B was chosen for the app icon because it stays legible at launcher scale.
The denser seal and notch also create a distinct visual system for the custom
navigation and state glyphs used in the interface.

## Programmatic generation record

Tool: local Python/Pillow generator `tools/render_brand.py`.
Size: 1024 x 1024 RGBA. Background: warm ivory. Shapes are direct geometry authored
for this project; generation is deterministic and does not contact a model endpoint.

| Asset | SHA-256 |
| --- | --- |
| `docs/brand/source/direction-a.png` | `dca290add1e5a675c61c748fc20515c3441c0fa3412f79687dfb57e7135e6901` |
| `docs/brand/source/direction-b.png` | `8e7fea4e2df4d55007cb686cc9484653f9028ee29392c7f2a4a34aace09deb5b` |
| `AppScope/resources/base/media/app_icon.png` | `dd27edbf08f8084f2c923a802ef8cb521ac3febab62a9c280fd0b3ae112e1727` |
| `entry/src/main/resources/base/media/app_icon.png` | `f714c2073775121b639b5eff6085ac0873008cd430060fb7767507a0aa644a00` |

## Export steps

The selected master is centre-cropped and resized into the HarmonyOS app icon and
launch resource. The raw source studies remain in `docs/brand/source/`. Use
`python tools/render_brand.py --export` to reproduce all files.
