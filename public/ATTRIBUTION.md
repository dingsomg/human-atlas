# Anatomy data attribution

The atlas combines two sources: 2,234 pieces from BodyParts3D and 941 pieces adapted from Z-Anatomy.

## BodyParts3D

BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International.

- License: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html (updated 2025-02-27)
- Dataset: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html
- License terms: https://creativecommons.org/licenses/by/4.0/
- Source geometry: `isa_BP3D_4.0_obj_99.zip`, BodyParts3D 4.0.
- English names and relationships: IS-A and PART-OF concept, element, and inclusion tables from the same archive.
- Publication: Mitsuhashi et al. (2009), BodyParts3D: 3D structure database for anatomical concepts. https://doi.org/10.1093/nar/gkn613

Adaptations: axes and units converted from millimeters/Z-up to meters/Y-up; translated to rest at the stage; geometry simplified using meshoptimizer with 0.2% relative error limit per structure; normals quantized to signed 16-bit; packed into binary chunks; curated display system groupings and colors; 47 pieces renamed where the source name did not match where the piece lies, each listed with its reason in `scripts/correct-labels.mjs`; 16 names capitalised; bounding boxes recomputed from the simplified meshes. The source contains 2,234 individual OBJ meshes; all remain represented. The BodyParts3D hierarchy contributes 3,432 named FMA concepts, which may reference multiple meshes. The renaming left 11 of them without a mesh, so they were removed, and it added 19 FMA concepts for the corrected names, which makes 3,440. Original source identity is preserved in the manifest.

Source OBJ comments mention an older CC BY-SA 2.1 Japan license. The official current database license linked above supersedes that legacy text and explicitly permits redistribution and adaptation under CC BY 4.0.

BodyParts3D represents an adult male reference anatomy based on TARO MRI and anatomical illustration refinements. It is not a complete model of every possible human anatomical structure or variation. This interface is educational and is not a clinical tool.

## Z-Anatomy

Files `models/body-15.bin` and `body-16.bin` (and their `.gz` copies) contain geometry adapted from Z-Anatomy and are licensed under **CC BY-SA 4.0**. Anything you adapt from them has to be shared under the same license.

- Models from the Z-Anatomy project, published with the Z-Anatomy app by Lluís Vinent Juanico: https://github.com/LluisV/Z-Anatomy
- GLB conversion used here: https://github.com/stanisic-dev/anatomy-3d
- License: https://creativecommons.org/licenses/by-sa/4.0/
- Z-Anatomy is itself based in part on BodyParts3D, © The Database Center for Life Science.

Adaptations: 941 structures that BodyParts3D lacks were selected; each was warped to fit the BodyParts3D body using structures both sources share, except lymph nodes, glands, bursae and fat pads, which were moved without changing their shape; pieces were then kept as clear of bone as they are in the source model; mirrored to the other side where the source models one side; geometry simplified; normals quantized; names normalised to match the atlas; grouped into the atlas systems. The scripts are in `scripts/z-anatomy`.

The alignment was done by computer and has not been reviewed by an anatomist. As a check, 801 of the pieces lie within 3 mm of a structure both sources share, and for those the distance to that neighbour changed by a median of 0.6 mm between the source model and this atlas (1.2 mm at the 90th percentile, 2.8 mm at the 99th, 7.7 mm at worst). The other 140 pieces have no shared structure that close, so this check does not cover them. The two bodies also differ in build, so a piece can sit a few millimetres from a neighbour it touches in the source model. The inner ear, middle ear and kidney interior models distributed with Z-Anatomy were left out because their terms are non-commercial or unclear.

## Historical assets (not included in the current release)

Earlier repository revisions included female reference anatomy: Kristen Browne and Heidi Schlehlein, Human Reference Atlas / HuBMAP, *3D Reference Organ Set for Female v1.5* (2023). CC BY 4.0. Geometry adapted for this viewer.

- Source DOI: https://doi.org/10.48539/HBM352.BTSQ.586
- Dataset: https://lod.humanatlas.io/ref-organ/united-female/v1.5
- Original GLB: https://cdn.humanatlas.io/digital-objects/ref-organ/united-female/v1.5/assets/3d-vh-f-united.glb
- License: https://creativecommons.org/licenses/by/4.0/

Adaptations: translated native meter/Y-up coordinates onto the stage, coincident vertices welded and source normals averaged, geometry simplified with a 0.2% per-structure relative error bound, and normals quantized. Colors and display systems are curated for this interface. All 888 source meshes are represented, with 1,073 source nodes available as selectable individual or compound concepts.

This is a reference assembly with whole-body surface and selected organs, including female reproductive anatomy. Its skeleton and muscle coverage is partial. It is not a complete model of every human structure or a single-person scan. Eight placenta/umbilical structures are classified under Pregnancy reference and hidden by default.
