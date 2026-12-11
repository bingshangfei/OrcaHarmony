#!/usr/bin/env python3
"""Generate the two original OrcaHarmony mark studies and raster app assets."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageDraw

IVORY = (243, 239, 227, 255)
INK = (33, 49, 46, 255)
CORAL = (185, 95, 73, 255)
WEED = (84, 118, 101, 255)
MIST = (214, 205, 187, 255)


def save_png(image: Image.Image, path: Path) -> str:
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, format='PNG', optimize=True)
    return hashlib.sha256(path.read_bytes()).hexdigest()


def beacon() -> Image.Image:
    image = Image.new('RGBA', (1024, 1024), IVORY)
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((132, 132, 892, 892), radius=184, fill=(255, 253, 247, 255))
    draw.polygon([(193, 406), (512, 168), (817, 430), (648, 738), (391, 738)], fill=INK)
    draw.polygon([(376, 441), (512, 323), (647, 441), (512, 574)], fill=CORAL)
    draw.polygon([(512, 574), (648, 738), (512, 852), (391, 738)], fill=WEED)
    draw.line([(282, 827), (743, 827)], fill=MIST, width=24)
    return image


def porcelain_notch() -> Image.Image:
    image = Image.new('RGBA', (1024, 1024), IVORY)
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((134, 134, 890, 890), radius=88, outline=MIST, width=14,
                           fill=(255, 253, 247, 255))
    draw.pieslice((198, 198, 826, 826), start=42, end=318, fill=WEED)
    draw.pieslice((270, 270, 746, 746), start=40, end=320, fill=INK)
    draw.rounded_rectangle((443, 454, 628, 703), radius=32, fill=CORAL)
    draw.polygon([(508, 506), (569, 564), (512, 627), (451, 566)], fill=IVORY)
    draw.line([(241, 706), (478, 706), (594, 771)], fill=CORAL, width=20)
    return image


def write_docs(root: Path, output: dict[str, object]) -> None:
    lines = [
        '# Original brand studies',
        '',
        'These two marks were authored from the same new flat paper-cut visual grammar.',
        'Neither drawing nor the export script uses a historical client asset or a',
        'third-party icon library. The chosen app asset is generated locally from the',
        'source drawing, not traced from a screenshot.',
        '',
        '## Direction A: folded beacon',
        '',
        'A paper landscape folds upward into a small coral light. It communicates direction',
        'without using a rocket, a literal animal, or a stock terminal glyph.',
        '',
        '## Direction B: porcelain notch',
        '',
        'A quiet ceramic slab carries one carved path and a coral seal. Its geometry is denser',
        'and more product-like, with a recognizable small-size silhouette.',
        '',
        'Direction B was chosen for the app icon because it stays legible at launcher scale.',
        'The denser seal and notch also create a distinct visual system for the custom',
        'navigation and state glyphs used in the interface.',
        '',
        '## Programmatic generation record',
        '',
        'Tool: local Python/Pillow generator `tools/render_brand.py`.',
        'Size: 1024 x 1024 RGBA. Background: warm ivory. Shapes are direct geometry authored',
        'for this project; generation is deterministic and does not contact a model endpoint.',
        '',
        '| Asset | SHA-256 |',
        '| --- | --- |',
    ]
    for name, digest in output.items():
        lines.append(f'| `{name}` | `{digest}` |')
    lines.extend([
        '',
        '## Export steps',
        '',
        'The selected master is centre-cropped and resized into the HarmonyOS app icon and',
        'launch resource. The raw source studies remain in `docs/brand/source/`. Use',
        '`python tools/render_brand.py --export` to reproduce all files.',
        '',
    ])
    (root / 'docs/brand/README.md').write_text('\n'.join(lines), encoding='utf-8', newline='\n')


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--export', action='store_true', help='write app resources')
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    source = root / 'docs/brand/source'
    a_path = source / 'direction-a.png'
    b_path = source / 'direction-b.png'
    digests = {
        'docs/brand/source/direction-a.png': save_png(beacon(), a_path),
        'docs/brand/source/direction-b.png': save_png(porcelain_notch(), b_path),
    }
    if args.export:
        chosen = Image.open(b_path).convert('RGBA').resize((512, 512), Image.Resampling.LANCZOS)
        digests['AppScope/resources/base/media/app_icon.png'] = save_png(
            chosen, root / 'AppScope/resources/base/media/app_icon.png')
        digests['entry/src/main/resources/base/media/app_icon.png'] = save_png(
            chosen.resize((256, 256), Image.Resampling.LANCZOS),
            root / 'entry/src/main/resources/base/media/app_icon.png')
    (root / 'docs/brand/hashes.json').write_text(
        json.dumps(digests, indent=2) + '\n', encoding='utf-8', newline='\n')
    write_docs(root, digests)


if __name__ == '__main__':
    main()
