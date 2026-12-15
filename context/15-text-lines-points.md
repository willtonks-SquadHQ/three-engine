# Text, lines and points

*three.js r187. `FontLoader`, `TextGeometry` and `LineMaterial` checked in `vendor/three/examples/jsm/`.*

## Text: which way

| Way | Looks | Cost | Accessible | Use |
|---|---|---|---|---|
| **HTML over the canvas** | Perfect, any web font | None | Yes | Default for all real words: titles, labels, prices, instructions |
| `CSS2DRenderer` labels | HTML that follows a 3D point | Low | Yes | Pins and callouts on parts |
| Canvas texture on a plane or `Sprite` | Bitmap; blurs close up | Low | No | Signs, plaques and labels that must sit *in* the scene |
| `TextGeometry` (extruded 3D letters) | Solid letters with depth and bevel | Medium (many triangles) | No | Hero titles in 3D, logos, letters that cast shadows |
| `ShapeGeometry` from a font | Flat filled letters | Low | No | Crisp flat text on a surface |
| SDF text (troika-three-text) | Crisp at any size | Low | No | **Not bundled** (MIT, separate library); not used here |

Rule from the HTML-Portfolio skills: real words stay in HTML. 3D text is decoration and must be repeated in HTML (or `aria-label`) if it carries meaning.

## TextGeometry

Fonts for `TextGeometry` are **typeface JSON** files (glyph outlines converted from a font). In `assets/fonts/` (each with `source.json`):

| Folder | Files | Licence |
|---|---|---|
| `droid-sans/` | regular, bold | Apache 2.0 |
| `droid-sans-mono/` | regular | Apache 2.0 |
| `droid-serif/`, `droid-serif-bold/` | regular, bold | Apache 2.0 |

These came from the three.js repository's `examples/fonts` (the npm package doesn't include them). Helvetiker and Optimer, also in that folder, are under the MgOpen licence, which is not on our accepted list, so they were left out (15 Dec 2026).

```js
import fontUrl from 'asset:fonts/droid-sans/droid_sans_bold.typeface.json';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';

const font = await new FontLoader().loadAsync(fontUrl);
const geometry = new TextGeometry('BUILD', {
  font,
  size: 1,                // height of capitals in world units (default 100 in FontLoader.generateShapes)
  depth: 0.25,            // extrusion; the default 50 is in font units: ALWAYS set it
  curveSegments: 8,
  bevelEnabled: true,     // default false
  bevelThickness: 0.03,   // default 10: always set it if bevelling
  bevelSize: 0.02,        // default 8
  bevelSegments: 3,
});
geometry.center();        // text starts at the origin's left by default
```

`TextGeometry` is an `ExtrudeGeometry`, so it has two material groups: 0 = front and back faces, 1 = sides and bevel. `new THREE.Mesh(geometry, [faceMaterial, sideMaterial])` gives two-tone letters.

`font.generateShapes(text, size = 100, direction = 'ltr')` gives `Shape[]` for flat text (`ShapeGeometry`) or for your own extrusions along a curve.

Making more fonts: convert a TTF with an open licence (OFL, Apache) to typeface JSON with facetype.js (an offline converter; keep the font's licence file beside it), or use `TTFLoader` (needs the opentype.js library, not bundled). Keep the character set small (Latin) to keep the JSON small.

### Canvas text texture

```js
function labelTexture(text, { font = '600 64px system-ui, sans-serif', fg = '#111', bg = '#fff', pad = 24 } = {}) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  g.font = font;
  const w = Math.ceil(g.measureText(text).width) + pad * 2, h = 64 + pad * 2;
  c.width = w; c.height = h;
  g.font = font; g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = fg; g.textBaseline = 'middle'; g.fillText(text, pad, h / 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { tex, aspect: w / h };
}
```

Draw at 2× the size it appears for sharpness. `webxr/Text2D.js` has `createText(message, height)`, a tiny version of this.

## Lines

### Thin lines (1 px)

`Line` (connected), `LineSegments` (pairs), `LineLoop` (closed). Material `LineBasicMaterial({ color })` or `LineDashedMaterial({ dashSize, gapSize })` (call `line.computeLineDistances()` for dashes).

**`linewidth` is ignored** on almost every platform (WebGL limits lines to 1 px). For thick lines use `Line2`.

### Thick lines: Line2

```js
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const geometry = new LineGeometry();
geometry.setPositions(points.flatMap((p) => [p.x, p.y, p.z]));
geometry.setColors(colours);                         // optional, per vertex
const material = new LineMaterial({ color: 0xffffff, linewidth: 3, worldUnits: false, dashed: false, vertexColors: false });
const line = new Line2(geometry, material);
line.computeLineDistances();
api.onResize.push((w, h) => material.resolution.set(w, h));   // REQUIRED: or lines draw wrong size
```

`LineMaterial` properties: `color`, `linewidth` (pixels, or world units with `worldUnits: true`), `dashed`, `dashScale`, `dashSize`, `dashOffset`, `gapSize`, `opacity`, `resolution`, `alphaToCoverage`, `worldUnits`. Also `LineSegments2` + `LineSegmentsGeometry` (pairs), and `Wireframe` + `WireframeGeometry2` (fat wireframes of a mesh).

Line uses: plans and set-out drawings in 3D, dimension lines, routes and paths, data charts, sketchy "blueprint" looks, animated drawing (grow `geometry.instanceCount` or `setDrawRange`).

### Dimension lines (builder drawings)

A dimension = a thick line between two points, two short ticks at 45°, and an HTML or canvas label at the midpoint showing the length in millimetres (`Math.round(a.distanceTo(b) * 1000).toLocaleString('en-AU') + ' mm'`). Offset it from the object so it doesn't sit on the edge. Keep the label facing the camera (`Sprite` or `CSS2DObject`).

### Edges for a technical look

`new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 15), new THREE.LineBasicMaterial({ color: ink }))` added as a child of the mesh draws only real edges. With a white `MeshBasicMaterial` on the mesh you get an architect's white-card model.

## Points

```js
const n = 20000, positions = new Float32Array(n * 3);
for (let i = 0; i < n; i++) positions.set([THREE.MathUtils.randFloatSpread(20), Math.random() * 6, THREE.MathUtils.randFloatSpread(20)], i * 3);
const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
const points = new THREE.Points(geometry, new THREE.PointsMaterial({ size: 0.04, sizeAttenuation: true, color: palette.accent, transparent: true, opacity: 0.8, depthWrite: false }));
```

`PointsMaterial`: `size`, `sizeAttenuation` (shrink with distance), `map` (a round dot texture), `alphaMap`, `vertexColors`, `alphaTest`. Square by default; use a radial-gradient `CanvasTexture` as `map` (with `alphaTest: 0.01` or `depthWrite: false`) for round soft dots, or a shader (`13-shaders.md`).

Uses: dust motes in sunlight, stars, snow, sparks from an angle grinder (careful with Will's no-machines pitch rule), point-cloud site scans (`PCDLoader`, `XYZLoader`, `PLYLoader`), data scatter plots.

### Sampling points on a model's surface

```js
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
const sampler = new MeshSurfaceSampler(mesh).build();
const p = new THREE.Vector3(), nrm = new THREE.Vector3();
for (let i = 0; i < count; i++) { sampler.sample(p, nrm); positions.set([p.x, p.y, p.z], i * 3); }
```

Particles that form a shape (a house appearing out of dust), grass on terrain, rivets on a sheet, moss on a stump.

## Sprites

`new THREE.Sprite(new THREE.SpriteMaterial({ map, color, sizeAttenuation: true }))`: a quad that always faces the camera. Scale with `sprite.scale.set(w, h, 1)`. Use for labels, glows (additive blending), billboards, simple trees far away. `Lensflare` (add-on) builds sun flares from sprite-like elements.
