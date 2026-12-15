# Designing 3D scenes that look good

*Art direction for three.js work in this folder. Our own writing, drawing on standard photography, film and product-visualisation practice.*

Technical correctness gets a scene on screen. These principles make people stop scrolling.

## 1. Know what the scene is for

Before any code, write one line: **who looks at this, and what should they feel or understand?** "A builder sees how a wall frame goes together" leads to a clean exploded view with labels. "A prospect feels SquadHQ is modern" leads to a calm hero object with beautiful light. The same model, two completely different scenes. (Rule 1 of the HTML-Portfolio six rules: fit for purpose.)

## 2. One subject

- One hero object or idea per view. Everything else supports it or goes.
- Make the subject the brightest, most contrasting, sharpest thing, near a third line or dead centre (product turntables).
- Use the background to push it forward: darker, cooler, softer, out of focus, or plain.

## 3. Composition

| Principle | In three.js |
|---|---|
| Rule of thirds | Offset the subject with `camera.setViewOffset` or by moving the target, so text has room on one side |
| Leading lines | Paths, rails, rows of studs and fence lines pointing at the subject |
| Framing | Foreground elements (a doorway, a branch) darker and out of focus at the edges |
| Depth | Foreground, middle, background layers; fog and colour shift with distance |
| Negative space | Empty space around the subject reads as premium |
| Scale cues | Something of known size (a door, a stair, a chair) so the viewer reads scale. Avoid people per the pitch rules |
| Horizon | Keep it straight; place it on a third line, never cutting the subject's neck |
| Camera height | Eye level (1.6 m) feels real; low feels heroic; high feels like a plan or a model |

### Lens choice is mood

Wide (24 mm, fov ~50°) for spaces and drama; normal (35 to 50 mm) for honest views; long (85 mm+, fov under 20°) for calm product shots and to flatten facades. See `02-cameras.md`.

## 4. Light first, then materials

- A scene with mediocre models and great light beats the reverse.
- Decide where the light comes from and why (sun, window, softbox). Shadows must agree with it.
- Use contrast to direct the eye: lit subject, darker surroundings.
- Rim light separates a dark object from a dark background.
- Warm vs cool: warm key, cool fill (or the reverse) gives depth and life.
- An environment map for reflections is the single biggest upgrade to any material (`08-environment-and-sky.md`).

## 5. Colour

- 60 / 30 / 10: a dominant colour (background, large surfaces), a secondary, a small accent on the subject.
- Neutral materials let the accent sing. In this folder the accent comes from `palette.accent`.
- Lower saturation for large areas, full saturation only in small accents.
- Dark scenes: emissive and bloom feel magical. Light scenes: soft shadows and AO feel architectural.
- Check that HTML text over the canvas passes WCAG contrast at every point it can sit over.

## 6. Materials: believable, not perfect

- Nothing in the real world has perfectly sharp edges: bevel (`RoundedBoxGeometry`, `bevelEnabled`) catches highlights.
- Nothing is perfectly clean or uniform: a roughness map, slight colour variation per instance, edge wear.
- Roughness variation sells materials more than colour does.
- Real albedos: avoid pure black (`#000`) and pure white (`#fff`).

## 7. Motion: slow and purposeful

- Idle motion should be slow enough that you notice it after a second, not immediately (a 20 s turntable, a 6 s float).
- Camera moves ease in and out; never linear, never sudden.
- Stagger reveals. Overlap actions. Let things settle.
- Respect reduced motion: a finished still frame.

## 8. Restraint and polish

The difference between amateur and professional is mostly what's left out and how carefully the remainder is finished.

Polish checklist:

1. Antialiasing on (or SMAA/FXAA with post-processing).
2. Tone mapping chosen deliberately (Neutral for brand fidelity).
3. Shadows soft and grounded; no acne, no floating.
4. Contact shadows or AO where objects meet the ground.
5. No visible seams, z-fighting or flicker.
6. A background that doesn't fight the subject.
7. Sensible camera limits (can't zoom inside or under).
8. Load gracefully: poster or fade-in, no flash of black.
9. Thumbnail looks as good as the live page.
10. At phone width, the subject is still clear and text doesn't cover it.

## Styles worth having in the toolkit

| Style | Recipe |
|---|---|
| **Clean product** | Studio environment, soft key, shadow floor, light grey or brand background, Neutral tone mapping, slow turntable |
| **Architect's white-card model** | White `MeshStandardMaterial` (roughness 0.9) plus `EdgesGeometry` lines in ink, soft sky light, AO; orthographic or long lens |
| **Blueprint** | Dark blue background, white thin lines (`EdgesGeometry`, `Line2`), a grid shader, no shading |
| **Clay render** | Every material one warm grey (roughness 1), strong AO, soft daylight: shows form only |
| **Toy / miniature** | Saturated colours, rounded edges, tilt-shift blur, high camera, long lens |
| **Low-poly** | `flatShading: true`, few segments, gradient sky, vertex colours |
| **Cel / toon** | `MeshToonMaterial` with a 3-band gradient, outlines (inverted hull or `OutlineEffect`) |
| **Cinematic night** | Dark blue ambient, warm practical lights, emissive windows, bloom, fog, ACES |
| **Golden hour** | Low warm sun, long shadows, cool hemisphere sky, bloom on highlights, slight haze |
| **Holographic / tech** | Fresnel rim, additive blending, scanline shader, emissive accent on dark |
| **X-ray / exploded** | Translucent outer shell (or clipping plane), inner parts in solid colour, parts moved apart along their assembly direction |
| **Data sculpture** | Bars, columns or ribbons from data values; one accent for the highlighted value; labels in HTML |

## For the builder shelf specifically

- **Clarity beats realism.** A builder wants to understand how it goes together. Colour by trade or member type (studs, plates, noggins, lintels), label sparingly, explode along the assembly direction.
- **Real dimensions, always.** A 90 × 45 stud must look like one next to a 140 × 45 plate. Builders notice wrong proportions instantly.
- **Construction sequence as story.** Slab → frame → roof frame → roof sheeting → cladding → windows, revealed in order: the most powerful animation for this audience.
- **Australian context.** Colorbond-style roof colours (made-up names in our palettes), brick veneer, timber frame at 450 or 600 mm centres, eaves, hip and gable roofs, a north-facing living area. See `18-builder-3d.md`.
- **No people, vehicles or machines** in anything for TradiePitch (Will's rule; it looked tacky).

## Learning from great 3D on the web

Patterns seen across award-winning three.js sites (recorded as ideas, never copied; see the HTML-Portfolio legal rules):

- A single beautifully lit object that reacts gently to the pointer.
- Scroll as the timeline: the camera travels while HTML chapters appear.
- Materials doing the work: glass, iridescence and transmission catch the eye more than geometry.
- Particles forming and dissolving shapes as transitions.
- A small world (a diorama on a floating island) you can orbit: contained, readable, charming.
- Sound and haptics (optional, off by default).
- Excellent loading: a preloader that is itself part of the experience.
