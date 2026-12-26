# Human Atlas 3D

An interactive 3D human anatomy explorer and medical study suite built with React, Three.js, and shadcn/ui. Dissect an adult male reference body into **3,195 individually selectable meshes**, explore **15 anatomical systems**, and search **4,823 named concepts**—with 100% local persistence in IndexedDB and zero external API keys.

## Features

### 3D Studio & Dissection Engine
- **Animated Camera Fly-To**: Smooth cubic-eased camera glides when selecting structures, stepping through lessons, or localizing clinical lesions.
- **3D Caliper Measurement Tool (`M`)**: Click any two anatomical landmarks in 3D space to measure real-world distance in `mm` / `cm`.
- **Cross-Section Clipping Planes**: Interactive Sagittal, Coronal, and Transverse slicing planes with glowing 3D guide grids.
- **Layer Dissection (`H` / `Z`) & X-Ray Ghost Mode (`G`)**: Peel away obstructing structures with full undo stack or toggle translucent ghost context.
- **3D Callout Labels (`L`), Dark/Light Studio (`T`), & PNG Snapshot (`P`)**: Export high-res transparent/studio screenshots for lecture notes and Anki decks.
- **Saved Dissection Scenes**: Bookmark and restore custom combinations of visible systems, dissected layers, clipping planes, and camera angles.

### Clinical & Study Suite (100% Local IndexedDB)
- **Structured Clinical Dossiers**: 35+ high-yield structures with Latin names, regions, blood supply, innervation, functional summaries, clinical pearls, 6 nearest 3D spatial neighbors, Web Speech audio pronunciation, and personal local study notes.
- **3D Lesion Simulator & Interactive Pathway Tracer**: Localize classic clinical vignettes directly on the 3D body and trace systemic arterial flow, corticospinal motor tracts, and hepatobiliary-portal pathways station by station.
- **Spaced-Repetition Flashcards (SM-2)**: 3D Visual ID and Clinical Recall modes with next-interval previews, daily study streak, System Mastery Heatmap, and 1-click **Anki CSV export**.
- **3D Practical Exams**: Click-to-find, name-it, and timed exams on about 1,600 structures at three difficulty levels. Test the whole body, any mix of 12 sections and their topics, or an exact list of structures, then practise the ones you missed.

## Run locally

Requires Node.js 22.13 or newer. No API keys or accounts are needed.

```sh
npm ci
npm run dev
```

Open http://localhost:3016. To build the static site, run `npm run build`; the output is in `dist/`.

## Validate

```sh
npm run check
node scripts/validate-atlas.mjs
node scripts/validate-interactions.mjs
npm run build
```

## Anatomy data

The viewer uses **BodyParts3D 4.0**, an adult male reference anatomy licensed **CC BY 4.0**, plus 961 pieces adapted from **Z-Anatomy**, licensed **CC BY-SA 4.0**, that fill gaps such as peripheral nerves, brainstem nuclei and ligaments. The added pieces were aligned to the BodyParts3D body by computer and have not been reviewed by an anatomist. Full credits, source links, and adaptation details are in [ATTRIBUTION.md](public/ATTRIBUTION.md). This is an educational explorer, not a diagnostic or surgical tool.

## License

Original application code is released under the [MIT License](LICENSE). **The anatomy data has its own licenses**: CC BY 4.0 for BodyParts3D, and CC BY-SA 4.0 for the adapted Z-Anatomy geometry in `public/models/body-15`, `body-16` and `body-17`. Preserve the attribution when redistributing it, and share adaptations of the Z-Anatomy geometry under the same license.
