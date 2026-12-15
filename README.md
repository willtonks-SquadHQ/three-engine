# 07-three-engine: the three.js library

*Started 15 December 2026 (Will: a folder just for the three.js engine, with a lot of context, many shapes and designs from public libraries and some made here).*

Everything SquadHQ needs to build with three.js in one place: the engine itself, a reference library to learn and look things up, a gallery of shapes, models, materials and full scenes to copy from, and the tools that pack any of it into one offline HTML page.

**Open `gallery/index.html`** to browse everything (build it first, below). **Open `gallery/studio.html`** to flick through every code-made shape in one page.

## What's here

| Folder | What it holds |
|---|---|
| `vendor/three/` | three.js **r187**, the complete npm package, **unedited** (MIT, `LICENSE` inside). Same release as the deck engine's copy in `06-skills/slide-presenter/lib/vendor/`, but with every add-on: loaders, controls, extra geometries, effects, WebGPU and TSL builds |
| `context/` | The reference library: how three.js works, cameras, geometry, materials, light, colour, models, animation, interaction, performance, post-processing, shaders, WebGPU, design guide, 3D for builders, add-ons catalogue, glossary, troubleshooting, licensing, gotchas and recipes. Start at `context/00-index.md` |
| `library/<shelf>/<id>/` | One shape, model or material per folder: `shape.js` (how to make it) and `meta.json` (name, about, tags, source and licence). Shelves below |
| `designs/<id>/` | Full scenes made here: `scene.js` + `meta.json` |
| `assets/` | Downloaded open-licensed files (models as `.glb`, PBR textures, HDRI skies, fonts), each folder with a `source.json` saying where it came from and its licence |
| `kit/` | Shared code: `kit.js` (the render loop rules and loading helpers), `viewer.js` (the shape viewer), `design.js`, `studio.js` |
| `pages/` | Page templates: `viewer.html`, `design.html`, `studio.html`, `index.html` |
| `tools/` | `pack.py` (any entry into one offline page), `build.py` (the whole gallery), `thumbs.py` (thumbnails and the render check), `gltf_to_glb.py` (join a glTF into one file) |
| `gallery/` | Built output: `index.html`, `studio.html`, `thumbs/`, and `pages/` (one page per entry; not kept in git, rebuilt by `build.py`) |

### Shelves

| Shelf | What's on it |
|---|---|
| `core` | Every geometry built into three.js |
| `addons` | Shapes from three.js's add-ons (rounded box, teapot, parametric, convex, marching cubes, fat lines, modifiers) |
| `curves` | Curves, tubes, lathes, extrusions and parametric surfaces |
| `text` | Type in 3D |
| `materials` | Code-made material showcases, plus PBR textures (`tex-…`) and HDRI skies (`sky-…`) |
| `models` | Free downloaded models (Poly Haven, Khronos glTF samples and others), each with its licence |
| `builder` | Construction parts in real units: frames, trusses, roofs, stairs, brickwork, slabs, decks, sheds |
| `ours` | Shapes made here |

## Commands

Run from `HTML-Portfolio/`. Standard-library Python only; Chrome for thumbnails.

```
python3 -I 07-three-engine/tools/build.py                    # every page, the studio and the index
python3 -I 07-three-engine/tools/build.py --only=gyroscope   # one or a few pages, fast
python3 -I 07-three-engine/tools/thumbs.py --missing         # thumbnails for new pages (also the render check)
python3 -I 07-three-engine/tools/pack.py <entry.js> <out.html> [--page=…] [--set=key=value]
```

To use something in a real page: copy its `shape.js` or `scene.js` (and `kit/kit.js`) next to your page's scene, then pack it with `tools/pack.py`, or with `06-skills/three-engine/pack_three.py` if it needs only the add-ons the deck copy carries.

## Rules

- **The vendor folder stays unedited.** A newer three.js goes in as a new folder after checking the gotchas.
- **Open licences only** (CC0, public domain, MIT, Apache 2.0, CC BY 4.0), recorded in `source.json`; the packer writes the credits into every page that embeds an asset. Nothing from client folders; sample data fictitious.
- **Where it runs:** standalone pages, stitched sites and decks. **Not in Squad Pages**, which take no libraries.
- **Adding something:** read `AUTHORING.md`. Build it, run `thumbs.py` on it, look at the thumbnail, fix any FAIL.
- Australian English everywhere.

## Version history

- **15 Dec 2026, end of day:** **23 trade and site models, 234 entries in all** (models shelf 106), all Poly Haven CC0: tape measure, handsaw, claw hammer, crowbar, trowel, spade, extension ladder, bench vice, pipe wrench, portable generator, flood lights, tool cart, chain-link fence, power poles, roller doors, fire hydrants, manhole cover, concrete barrier, gutter and downpipe, iron gate, garden hose, watering can and gas bottle. All render with no console errors. Left out: Poly Haven's jacaranda tree (its 1k file is 205 MB, over GitHub's 100 MB limit and far too heavy for a page); check a model's size before fetching anything with a high polygon count.
- **15 Dec 2026, late afternoon:** **59 more free models, 211 entries in all** (models shelf 24 → 83). 43 from Poly Haven (CC0): site and services (steel drum, air-con unit, power box, utility box, industrial pipes, security camera, cordless drill, wet floor sign, metal bin, old tyre, cardboard box, steel shelves), hospitality (wine bottles, goblets, tea set, coffee cart, croissant, lime, apple), furniture (round table, outdoor setting, armchair, rocking chair, plastic chair), lighting (chandelier, candleholders, desk lamp, light bulb) and showpieces (chess set, marble bust, horse and cat statues, treasure chest, grandfather clock, boombox, film camera, old TV, ukulele, alarm clock, rubber duck, stone fire pit, mossy rocks, tall potted plant). 16 from the Khronos glTF samples (CC0 or CC BY 4.0, credits in each `source.json`), chosen for material extensions: anisotropy (wall lamp, carbon fibre), transmission (drinks fridge, broken window, glass vase), diffuse transmission (leafy plant, teacup), iridescence (olive dish), sheen and specular (leather sofa, silk pouf), clearcoat (wicker ball), punctual lights (flower lamp), plus avocado, barramundi, drink bottle and traffic cones. All render with no console errors. Left out: Khronos GlassHurricaneCandleHolder and PotOfCoals (carry the Khronos logo, a trademark), ScatterPlant (needs an extension three.js lacks), MosquitoInAmber (23 MB). Clear glass (light bulb, alarm clock face) reads dark on the dark studio background. Adds about 105 MB to git.
- **15 Dec 2026, afternoon:** the library filled: **152 entries** (139 shapes on eight shelves plus 13 designs), all rendering with no console errors or three.js warnings, every design's reduced-motion still frame checked. Shelves: core 21 (every built-in geometry), add-ons 15, curves 14, text 5, materials 33 (14 code-made, 12 PBR textures, 7 HDRI skies), models 24 (17 Poly Haven CC0, 7 Khronos CC0 or CC BY 4.0), builder 19, ours 8. Context: 25 reference files (about 40,600 words) checked against r187, including a generated catalogue of all 483 add-on modules. Left out on licence or robots.txt: Kenney (robots.txt bans Claude), Quaternius (robots.txt unreadable), Khronos DamagedHelmet, DragonAttenuation, ChronographWatch, CesiumMan, and the MgOpen fonts Helvetiker and Optimer. `thumbs.py --reduced` checks still frames; the kit's `mount` takes an async build and gives `api.redraw()`.
- **15 Dec 2026:** folder started. three.js r187 complete (npm, checksum checked against the registry). Packer with `asset:` imports, viewer, studio, gallery index, thumbnail tool, glTF joiner. First entries: torus knot, a CC0 Poly Haven stool, the gyroscope design; then the context library, shelves and designs.
