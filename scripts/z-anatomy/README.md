# Z-Anatomy import

Selects structures BodyParts3D lacks from the Z-Anatomy GLB files, fits them to the atlas body, and writes `body-15` to `body-17`.

These are the scripts as they were run, kept as a record. Paths point to `/tmp/za` (working files and the GLB downloads) and to the original checkout, so change them before running. Order:

1. `build.py` (uses `lib`, `warp`, `fit`, `names` and `spec`)
2. `slim.py`
3. `pack.py`, starting from the BodyParts3D-only `atlas.json`
4. `node scripts/compress-models.mjs`, then `node scripts/validate-atlas.mjs`

The geometry they produce is adapted from Z-Anatomy and licensed CC BY-SA 4.0. See `public/ATTRIBUTION.md`.
