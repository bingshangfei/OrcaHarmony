# Visual identity

The public snapshot uses original locally generated marks rather than a third-party icon set or an external visual asset collection.

## Directions

The first source study, `docs/brand/source/direction-a.png`, folds an abstract paper landscape into a coral beacon. The second, `docs/brand/source/direction-b.png`, uses a porcelain slab, a carved topographic notch, and a coral seal. Direction B was selected for the launcher because its denser silhouette remains readable at small sizes.

Both images share warm ivory, muted ink, brick coral, and seaweed green. Shapes are deliberately flat and paper-cut-like. No text, photographs, gradients, browser mockups, or third-party glyph paths are used.

## Reproduction

`tools/render_brand.py` deterministically renders the two 1024 x 1024 source studies and resizes the selected direction into the HarmonyOS app icon. Run:

```powershell
python tools/render_brand.py --export
```

Pillow is required for local regeneration. The script writes the generated image hashes to `docs/brand/hashes.json`.

The screenshots included under `docs/screenshots/` are evidence of the new source running on an emulator. They are not historical client captures and contain no real pairing code, token, account, or user workspace data.
