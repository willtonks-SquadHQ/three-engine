# One-file offline pages: how the packer works

*`tools/pack.py`, `tools/build.py`, `tools/thumbs.py`, as built on 15 December 2026.*

## The problem

three.js is a set of ES modules. A browser won't load modules from `file://` (blocked for security), most hosting places (a Claude artifact, an email attachment, a Squad record's Files tab) give no server, and our rules say **no CDN, no network, single file**. So every page in this folder carries its own copy of three.js and everything it imports, inside one HTML file.

## How `pack.py` does it

1. Start at the entry module (`shape.js`'s wrapper in `.build/<id>.js`, or a design's `scene.js`).
2. Follow every `import … from '…'`, `export … from '…'` and dynamic `import('…')`:
   - `three` → `vendor/three/build/three.module.js` (which itself imports `three.core.js`), `three/webgpu` → `build/three.webgpu.js`, `three/tsl` → `build/three.tsl.js`.
   - `three/addons/<path>` → `vendor/three/examples/jsm/<path>`.
   - `./` and `../` → files inside `07-three-engine/` (kit, library, designs, `.build`).
   - `asset:<path>` → a tiny generated module: `export default "data:<mime>;base64,…"` holding the file from `assets/<path>`. The asset folder's `source.json` is required and its credit is written into the page.
3. Each module is stored as text in a `<script type="text/plain" data-module="<key>">` tag, with its imports rewritten to `three-mod:<key>` markers.
4. A small loader at the end of the page turns each module into a `blob:` URL on demand (replacing markers with the blob URLs of what it needs, depth first) and `import()`s the entry. If anything fails, the page gets the `no-three` class and the error goes to the console.
5. The page template (`pages/viewer.html`, `design.html`, `studio.html`, `index.html`) supplies the HTML and CSS around it: `<!--three-->` marks where modules go, `{{key}}` words come from `--set=key=value`, `{{data}}` takes JSON from `--data` (escaped so it can't close the script tag).

Licences: three.js's MIT notice and every embedded asset's credit are written into a comment at the top of the page.

## Sizes

| Part | Size in a page |
|---|---|
| three.js WebGL (`three.module.js` + `three.core.js`) | about 2.1 MB |
| WebGPU build (core + webgpu + tsl) | about 3.9 MB |
| Typical add-ons (OrbitControls, RoomEnvironment, GLTFLoader) | 100 to 300 KB |
| An asset | its size × 4/3 (base64) |
| A 1k Poly Haven model | 2 to 6 MB in the page |
| A 1k HDRI | about 1.5 to 2 MB in the page |
| A 1k texture set (colour, normal, rough) | about 1 to 3 MB |

Aim for pages under 15 MiB (AUTHORING rule); 2 to 6 MiB is comfortable on a phone. The studio page (`gallery/studio.html`) carries every shape that embeds no asset, sharing one copy of three.js.

## Commands

```
python3 -I 07-three-engine/tools/pack.py <entry.js> <out.html> [--page=<page.html>] [--set=key=value …] [--data=<file.json>]
python3 -I 07-three-engine/tools/build.py [--only=<id>,<id>] [--no-pages] [--no-studio]   # library + designs → gallery/
python3 -I 07-three-engine/tools/thumbs.py [--only=<id>,…] [--missing] [--jobs=3]         # screenshots + render check
python3 -I 07-three-engine/tools/addons_catalogue.py [--check]                            # regenerate 19-addons-catalogue.md
python3 -I 07-three-engine/tools/fetch_polyhaven.py model|texture|hdri <slug> <name>      # CC0 assets at 1k
python3 -I 07-three-engine/tools/gltf_to_glb.py <in.gltf> <out.glb>                       # join a glTF into one GLB
```

`build.py` validates every `meta.json` (required fields, id matches folder, unique ids, licence and url present), writes wrappers into `.build/`, packs `gallery/pages/<id>.html` per entry, packs the studio, and writes `gallery/index.html` from the entries' metadata. `gallery/pages/` and `.build/` are not committed (`.gitignore`): rebuild them.

## The render check (thumbs.py)

- Starts Google Chrome headless with the GPU on (WebGL needs it), a random debugging port and its own profile.
- Opens each page at `#thumb` (the page hides its UI and turns on `preserveDrawingBuffer`), waits for `data-ready="1"` (set by the viewer two frames after the shape is shown, by designs after 2.5 s), up to 45 s, then 1.2 s more.
- Captures a screenshot, converts it to a 500 × 350 JPEG with `sips` (`gallery/thumbs/<id>.jpg`).
- Collects `Runtime.exceptionThrown` and console errors, warnings and asserts. **Any problem fails the run** (exit 1), including three.js deprecation warnings: that is how `20-deprecations-r187.md` is enforced.
- Always look at the thumbnails by eye too: a page can pass with a black or badly framed picture.

## Pitfalls

| Problem | Cause | Fix |
|---|---|---|
| "module not packed: …" in the console | An import the packer didn't see (built from a string at run time) | Import with a literal string |
| Page blank, no errors | `data-ready` never set, or the shape threw inside an async function that nobody awaited | Return the promise from `build`; check `thumbs.py` output |
| A loader tries to fetch a second file (a `.bin`, a texture next to a `.gltf`, Draco decoder) | Multi-file formats | Join into one `.glb` (`gltf_to_glb.py`); avoid Draco and KTX2 in packed pages |
| `fetch` of a data URL fails in an old browser | Very old browsers only | Not a concern for our targets |
| Page over 15 MiB | Big textures or models | Use 1k files, fewer assets per page, or split into two pages |
| Opens on a laptop, blank in a Claude artifact | Content Security Policy differences | Test the artifact copy; the blob-module method has worked for TradiePitch and the three samples |

## Squad Pages

None of this can go into a Squad Page (`sentinel.page/1`): no libraries, no canvas in section HTML, a 128 KiB script limit. Three.js pages are **standalone** (or decks), per the HTML-Portfolio rules. If Squad ever allows a large script or an embed, the packer's output would need a port, not just a copy.
