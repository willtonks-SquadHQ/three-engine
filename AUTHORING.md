# Adding to the three.js library

*15 December 2026. Read with `README.md`. Every entry follows these rules so `tools/build.py` can build it and the gallery can show it.*

## Where things go

| Kind | Folder | Code file | Built into |
|---|---|---|---|
| A shape, model or material sample | `library/<shelf>/<id>/` | `shape.js` + `meta.json` | `gallery/pages/<id>.html` (viewer) and, if it embeds no asset, `gallery/studio.html` |
| A full scene | `designs/<id>/` | `scene.js` + `meta.json` | `gallery/pages/<id>.html` (full screen) |
| A downloaded file (model, texture, sky, font) | `assets/<kind>/<name>/` | the files + `source.json` | embedded into any page that imports it |

Shelves: `core` (three.js's built-in geometries), `addons` (shapes from three.js's add-ons), `curves` (curves, tubes, lathes, extrusions, parametric surfaces), `text`, `materials` (one object showing a material, light or texture), `models` (free downloaded models), `builder` (construction parts), `ours` (shapes made here). `id` is lower-case-with-hyphens, unique across the whole folder, and equals the folder name.

## shape.js

```js
import * as THREE from 'three';
export default function build(ctx) {        // may be async
  // ctx: { THREE, scene, camera, renderer, palette, still, environment, meta }
  // palette: THREE.Colors from the page: stage, ink, accent, accent2, paper, metal, glass
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: ctx.palette.accent }));
  return mesh;                               // or { object, frame(dt, t), dispose() }
}
```

- The viewer sits the object on the floor, centres it, frames the camera, turns on shadows and adds a studio environment. Do not add your own lights, floor or camera moves unless the shape needs them (a material sample may add a light; say why in a comment).
- Size: anything is fine (the viewer frames it), but keep real units for builder parts (metres).
- `frame(dt, t)` is for gentle motion only; it never runs under reduced motion.
- Imports: `three`, `three/addons/<path>.js` (every r187 add-on is in `vendor/three/examples/jsm/`), files inside `07-three-engine` by relative path, and `asset:<path under assets/>` (gives a data: URL). Helpers in `kit/kit.js`: `loadGLB`, `loadColourTexture`, `loadDataTexture`, `loadHDR`, `studioEnvironment`, `cssColour`, `disposeObject`.
- No network, no `fetch` of outside URLs, no CDN. Everything must be in the page.

## scene.js (designs)

```js
import * as THREE from 'three';
export default function build(api) {
  // api: { THREE, renderer, scene, camera, host, still, pointer (-1..1), onResize[], onTheme[], render, palette, options }
  // set up here; return frame(dt, t) to move things. Set api.render = () => composer.render() when using post-processing.
}
```

The kit's `mount` gives a transparent canvas, so set `scene.background` (use `palette.stage` or a deliberate colour). Under reduced motion the kit draws one still frame: make that frame look finished.

## meta.json

```json
{
 "id": "torus-knot",
 "name": "Torus knot",
 "about": "One or two plain sentences: what it is and what is worth noticing.",
 "tags": ["knot", "tube"],
 "source": {"kind": "three-core", "ref": "THREE.TorusKnotGeometry", "licence": "MIT (three.js r187)", "url": "https://threejs.org/docs/#api/en/geometries/TorusKnotGeometry"},
 "zoom": 1.15,
 "float": false
}
```

- `source.kind`: `three-core`, `three-addon`, `three-example` (a pattern from an MIT three.js example, rewritten), `model`, `texture` or `ours`. Downloaded material also gives `title` and `author`. `licence` and `url` are required for every entry.
- Optional viewer settings: `zoom` (bigger = further away, default 1.15), `float` (hang the shape in the air instead of on the floor), `shadows: false`.

## assets/<kind>/<name>/source.json

```json
{"title": "Wooden Stool 02", "author": "Kuutti Siitonen", "licence": "CC0 1.0", "url": "https://polyhaven.com/a/wooden_stool_02",
 "via": "how it was fetched and anything changed", "fetched": "2026-12-15"}
```

- **Open licences only:** CC0, public domain, MIT, Apache 2.0, CC BY 4.0 (credit kept in `source.json`, which the packer writes into every page). No NC, ND or unclear licences; no files lifted from sites without a stated licence.
- Models go in as one `.glb` (`tools/gltf_to_glb.py` joins a `.gltf` and its files). Keep textures at 1k unless there is a reason; a page should stay under about 15 MiB.
- Check the site's robots.txt and terms before downloading in bulk; prefer a public API where the site offers one (Poly Haven does).

## Build and check

```
python3 -I 07-three-engine/tools/build.py --only=<id>,<id>     # pack those pages (fast)
python3 -I 07-three-engine/tools/thumbs.py --only=<id>,<id>    # thumbnail + render check (fails on console errors or three.js warnings)
python3 -I 07-three-engine/tools/build.py                      # everything, the studio page and the index
```

Look at the thumbnail of everything you add. Fix any FAIL. Australian English in all words; sample data fictitious; nothing from client folders.
