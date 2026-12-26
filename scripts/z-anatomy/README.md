# Z-Anatomy import

Selects structures BodyParts3D lacks from the Z-Anatomy models, fits them to the atlas body and writes them as `body-15.bin` and `body-16.bin` (941 pieces).

These are the scripts as they were run, kept as a record rather than a one-command build. Paths point to `/tmp/za` (working files, the GLB downloads and `za.json` from https://github.com/stanisic-dev/anatomy-3d) and to the original checkout, so change them before running. They need Python with numpy, scipy and fast_simplification.

## Order

1. **Find what both models share.** `pairs2.py`, `pairs3.py`, `pairs4.py`, then `anchors.py`. Every structure that exists in both models is aligned on its own; the ones that match well become the anchors that tie the two bodies together. `pa2.py` holds the acceptance thresholds.
2. **Pick the pieces.** `build.py` reads `spec.py`, which lists what to import, under which name and in which system. `LEFT_OUT` in `spec.py` lists what was dropped and why.
3. **Simplify.** `slim.py`.
4. **Place.** `place.py` moves each piece onto the atlas body with the anchor warp in `fit3.py`. Lymph nodes, glands, bursae and fat pads are moved rigidly so they keep their shape. A piece is then kept as clear of bone as it is in the source model (`inside2.py`), up to 2.5 mm.
5. **Pack.** `pack.py` appends the pieces to the BodyParts3D-only `atlas.json` as chunks 15 and 16. `scripts/correct-systems.mjs` has to have run on that atlas already.
6. **Finish in the repository.** `node scripts/compress-models.mjs`, `node scripts/correct-labels.mjs`, `node scripts/correct-bounds.mjs`, then `node scripts/validate-atlas.mjs`.

## Checks

- `evalfinal.py` and `evalrep.py` report, piece by piece, how much its distance to neighbouring shared structures changed, how much it was bent and how much of it sits inside bone.
- `dup.py` lists imported pieces that run alongside an existing piece closely enough to be the same structure under another name.
- `second.py` shows which Z-Anatomy structures land on a given atlas piece. It was the second opinion for `scripts/correct-labels.mjs`.

## Other files

- `lib.py` reads GLB files. `warp.py` gives the other scripts access to both models and matches their names.
- `cand.py` and `names.py` listed candidates while `spec.py` was written. They use the first, coarser fit in `fit.py`, which nothing else uses.

The geometry these scripts produce is adapted from Z-Anatomy and licensed CC BY-SA 4.0. See `public/ATTRIBUTION.md`.
