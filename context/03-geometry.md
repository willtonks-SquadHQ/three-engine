# Geometry

*three.js r187. Constructor arguments and defaults copied from `vendor/three/src/geometries/`.*

Geometry is the shape: a list of points (vertices) joined into triangles, plus extra data per point (normal, texture coordinate, colour). In three.js every geometry is a `BufferGeometry`.

## BufferGeometry and attributes

A `BufferGeometry` holds named **attributes**: flat typed arrays with an `itemSize` (how many numbers per vertex).

| Attribute | itemSize | Meaning | Needed for |
|---|---|---|---|
| `position` | 3 | x, y, z of each vertex | Everything |
| `normal` | 3 | Which way the surface faces at that vertex | Lighting |
| `uv` | 2 | Where on a texture this vertex sits (0 to 1) | Textures |
| `color` | 3 or 4 | A colour per vertex (`material.vertexColors = true`) | Painted geometry |
| `tangent` | 4 | Surface direction for normal maps (`computeTangents()`) | Some normal-map cases |
| `uv1`, `uv2`, `uv3` | 2 | Extra UV sets (light maps, AO in some models) | Optional |
| `skinIndex`, `skinWeight` | 4 | Bones that move a vertex | Skinned models |

Plus an optional **index**: a list of vertex numbers, three per triangle, so shared corners are stored once.

```js
const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.Float32BufferAttribute([
  0, 0, 0,   1, 0, 0,   1, 1, 0,   0, 1, 0,
], 3));
geometry.setIndex([0, 1, 2,   0, 2, 3]);   // two triangles make a square
geometry.computeVertexNormals();
geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
```

Triangle winding: corners listed **anticlockwise** as seen from the front. The back face is not drawn unless `material.side = THREE.DoubleSide`.

### Methods on BufferGeometry (r187)

| Method | What it does |
|---|---|
| `setAttribute(name, attr)`, `getAttribute`, `deleteAttribute`, `hasAttribute` | Manage attributes |
| `setIndex(array or attribute)`, `getIndex()` | Indexed triangles |
| `addGroup(start, count, materialIndex)`, `clearGroups()` | Use several materials on one geometry (pass an array of materials to the mesh) |
| `setDrawRange(start, count)` | Draw only part (grow a line, reveal a mesh) |
| `translate`, `rotateX/Y/Z`, `scale`, `applyMatrix4`, `applyQuaternion`, `lookAt` | Bake a transform into the vertices (moves the pivot) |
| `center()` | Move the geometry so its bounding box centre is at the origin |
| `setFromPoints(points)` | Positions from an array of `Vector2/3` (for lines) |
| `computeVertexNormals()`, `normalizeNormals()` | Make normals from the triangles |
| `computeTangents()` | Tangents for normal maps (needs index, position, normal, uv) |
| `computeBoundingBox()`, `computeBoundingSphere()` | Used by culling and raycasting; call after editing positions |
| `toNonIndexed()` | Every triangle gets its own three vertices (for flat shading or per-face colour) |
| `clone()`, `copy()`, `toJSON()`, `dispose()` | As named; `dispose()` frees GPU memory |
| `setIndirect(buffer, offset)` | New in recent releases: indirect drawing (advanced, WebGPU-leaning) |

### Changing vertices after creation

```js
const pos = geometry.attributes.position;
for (let i = 0; i < pos.count; i++) {
  pos.setY(i, Math.sin(pos.getX(i) * 2 + t));
}
pos.needsUpdate = true;
geometry.computeVertexNormals();      // if the shape changed, so did the normals
geometry.computeBoundingSphere();     // or culling and picking use the old size
```

If it changes every frame, mark the attribute `pos.setUsage(THREE.DynamicDrawUsage)` when you create it. For big moving meshes, do the movement in a shader instead (`13-shaders.md`).

## Indexed vs non-indexed

- **Indexed** (the built-ins are): shared vertices, smaller, smooth normals across faces.
- **Non-indexed**: every triangle separate. Needed for hard edges with per-face normals, per-face colours, or exploding a mesh into triangles.
- A cube has hard edges because `BoxGeometry` already duplicates corner vertices per face (24 vertices, not 8).
- `mergeVertices(geometry, tolerance)` (BufferGeometryUtils) joins duplicates back up; `toCreasedNormals(geometry, angle)` gives smooth normals except across sharp creases.

## Normals and shading

- `material.flatShading = true` gives faceted shading without changing the geometry.
- Normals that point inward make a shape look inside out (dark where it should be lit). Flip by reversing winding or `geometry.scale(-1, 1, 1)` plus re-computing (watch culling).
- `VertexNormalsHelper` (add-on) draws the normals as little lines.

## UVs

UVs map the surface to a texture: (0, 0) bottom-left of the image, (1, 1) top-right. Built-ins come with sensible UVs: a box maps the whole image to each face; a sphere wraps it like a world map; `ExtrudeGeometry` uses world coordinates (`WorldUVGenerator`), so set `texture.repeat` to a scale like `1 / 0.6` for a 600 mm tile.

For real-world sized materials (bricks, tiles, boards) on boxes of any size, either:

- scale `texture.repeat` per mesh to its size in metres (`06-textures-and-colour.md`), or
- write UVs from world positions yourself (`uv = position.xz / tileSize`), or
- use triplanar mapping in a shader (`13-shaders.md`).

`unwrapUVs.js` (add-on, uses the bundled xatlas-style approach) can unwrap custom geometry; `UVsDebug.js` draws a UV layout to a canvas for checking.

## The built-in geometries

All take sizes in world units. "Segments" are how finely curves are cut: more looks smoother and costs triangles.

| Class | Arguments (defaults) | Notes |
|---|---|---|
| `BoxGeometry` | `width = 1, height = 1, depth = 1, widthSegments = 1, heightSegments = 1, depthSegments = 1` | 24 vertices; one material group per face (6 groups) |
| `CapsuleGeometry` | `radius = 1, height = 1, capSegments = 4, radialSegments = 8, heightSegments = 1` | `height` is the straight middle part only |
| `CircleGeometry` | `radius = 1, segments = 32, thetaStart = 0, thetaLength = 2π` | A flat disc facing +Z; a pie slice with `thetaLength` |
| `ConeGeometry` | `radius = 1, height = 1, radialSegments = 32, heightSegments = 1, openEnded = false, thetaStart = 0, thetaLength = 2π` | `radialSegments = 4` makes a pyramid |
| `CylinderGeometry` | `radiusTop = 1, radiusBottom = 1, height = 1, radialSegments = 32, heightSegments = 1, openEnded = false, thetaStart = 0, thetaLength = 2π` | 3 groups: side, top, bottom. Different radii make a frustum; `radialSegments = 6` a hex prism |
| `DodecahedronGeometry` | `radius = 1, detail = 0` | 12 pentagons; `detail` subdivides towards a sphere |
| `EdgesGeometry` | `geometry = null, thresholdAngle = 1` | Lines along edges sharper than `thresholdAngle` degrees: technical-drawing outlines. Use with `LineSegments` |
| `ExtrudeGeometry` | `shapes, options = {}` | Pushes a 2D `Shape` into 3D. Options below |
| `IcosahedronGeometry` | `radius = 1, detail = 0` | 20 triangles; `detail` 3 to 5 gives the most even sphere ("icosphere") |
| `LatheGeometry` | `points = [Vector2…], segments = 12, phiStart = 0, phiLength = 2π` | Spins a profile (x = radius, y = height) round the Y axis: vases, bottles, columns, bollards |
| `OctahedronGeometry` | `radius = 1, detail = 0` | 8 triangles: a diamond |
| `PlaneGeometry` | `width = 1, height = 1, widthSegments = 1, heightSegments = 1` | Faces +Z; rotate `-π/2` round X to make a floor. Add segments to displace it (terrain, waves) |
| `PolyhedronGeometry` | `vertices = [], indices = [], radius = 1, detail = 0` | Any convex solid from points projected onto a sphere |
| `RingGeometry` | `innerRadius = 0.5, outerRadius = 1, thetaSegments = 32, phiSegments = 1, thetaStart = 0, thetaLength = 2π` | A flat washer; arcs with `thetaLength` |
| `ShapeGeometry` | `shapes, curveSegments = 12` | A flat filled 2D shape (holes allowed) |
| `SphereGeometry` | `radius = 1, widthSegments = 32, heightSegments = 16, phiStart = 0, phiLength = 2π, thetaStart = 0, thetaLength = π` | UV sphere; partial spheres (domes: `thetaLength = π/2`) |
| `TetrahedronGeometry` | `radius = 1, detail = 0` | 4 triangles |
| `TorusGeometry` | `radius = 1, tube = 0.4, radialSegments = 12, tubularSegments = 48, arc = 2π, thetaStart = 0, thetaLength = 2π` | Doughnut. `arc` cuts it round the ring. **New in recent releases:** `thetaStart`/`thetaLength` cut the tube's cross-section |
| `TorusKnotGeometry` | `radius = 1, tube = 0.4, tubularSegments = 64, radialSegments = 8, p = 2, q = 3` | Winds p times round the axis and q times through the hole |
| `TubeGeometry` | `path = (a QuadraticBezierCurve3), tubularSegments = 64, radius = 1, radialSegments = 8, closed = false` | A pipe along any `Curve` (handrails, cables, pipes) |
| `WireframeGeometry` | `geometry = null` | Every triangle edge as a line (use with `LineSegments`) |

### ExtrudeGeometry options

From `src/geometries/ExtrudeGeometry.js`:

| Option | Default | Meaning |
|---|---|---|
| `depth` | `1` | How far to push the shape (along +Z) |
| `steps` | `1` | Divisions along the depth |
| `curveSegments` | `12` | Smoothness of curved edges in the shape |
| `bevelEnabled` | `true` | Round or chamfer the front and back edges. **On by default**: turn it off for crisp building parts |
| `bevelThickness` | `0.2` | Bevel depth into the shape |
| `bevelSize` | `bevelThickness - 0.1` | Bevel distance out from the outline |
| `bevelOffset` | `0` | Start the bevel this far from the outline |
| `bevelSegments` | `3` | Smoothness of the bevel |
| `extrudePath` | none | A 3D curve to extrude along (instead of straight); bevel is ignored |
| `UVGenerator` | `WorldUVGenerator` | How UVs are made |

The bevel default catches people out: a floor plan extruded with defaults gets a 0.2 m rounded lip. Always pass `bevelEnabled: false` for architecture.

### Shapes and paths (2D)

```js
const plan = new THREE.Shape();
plan.moveTo(0, 0);
plan.lineTo(12, 0);
plan.lineTo(12, 8);
plan.lineTo(0, 8);
plan.closePath();

const courtyard = new THREE.Path();         // a hole
courtyard.absarc(6, 4, 1.5, 0, Math.PI * 2, true);
plan.holes.push(courtyard);

const slab = new THREE.ExtrudeGeometry(plan, { depth: 0.2, bevelEnabled: false });
slab.rotateX(-Math.PI / 2);                  // shape is in X/Y; turn it to lie on the ground (X/Z)
```

`Shape`/`Path` methods: `moveTo`, `lineTo`, `quadraticCurveTo`, `bezierCurveTo`, `splineThru`, `arc`, `absarc`, `ellipse`, `absellipse`, `closePath`, `getPoints(divisions)`. Holes must wind the opposite way to the outline (`ShapeUtils.isClockWise(points)` checks).

Because `rotateX(-π/2)` maps shape Y to world −Z, a plan drawn with +Y as "north" ends up with north towards −Z. Decide this once per project (`18-builder-3d.md`).

### Curves (for tubes, paths, camera moves)

Built in: `LineCurve(3)`, `QuadraticBezierCurve(3)`, `CubicBezierCurve(3)`, `CatmullRomCurve3(points, closed, curveType = 'centripetal', tension)`, `EllipseCurve`, `ArcCurve`, `SplineCurve`, `CurvePath` (joins curves). Every curve has `getPoint(t)`, `getPointAt(u)` (even spacing by length), `getTangent(t)`, `getPoints(n)`, `getSpacedPoints(n)`, `getLength()`, `computeFrenetFrames(segments, closed)`.

Add-ons: `CurveExtras.js` (named 3D curves: GrannyKnot, HeartCurve, VivianiCurve, KnotCurve, HelixCurve, TrefoilKnot, TorusKnot, CinquefoilKnot, TrefoilPolynomialKnot, FigureEightPolynomialKnot, DecoratedTorusKnot4a/4b/5a/5c), `NURBSCurve.js`, `NURBSSurface.js`, `NURBSVolume.js`.

## Add-on geometries (r187)

Import from `'three/addons/geometries/<Name>.js'`:

| Class | Arguments | Use |
|---|---|---|
| `RoundedBoxGeometry` | `width = 1, height = 1, depth = 1, segments = 2, radius = 0.1` | Soft-edged boxes: product shots, UI-ish 3D, furniture |
| `ParametricGeometry` | `func(u, v, target), slices = 8, stacks = 8` | Any surface from a formula; `ParametricFunctions.js` gives `klein`, `plane`, `mobius`, `mobius3d` |
| `LoftGeometry` | `sections = [], options = { closed = true, capStart = false, capEnd = false }` | **New:** skins a surface through cross-sections that can change shape along the way (the general case of lathe and tube): hulls, ducts, organic forms |
| `TextGeometry` | `text, { font, size, depth = 50, curveSegments, bevelEnabled = false, bevelThickness = 10, bevelSize = 8, … }` | 3D letters from a typeface font (`15-text-lines-points.md`). The defaults are in font units: always set `size` and `depth` |
| `ConvexGeometry` | `points = []` | The convex hull round a cloud of points: rocks, crystals, gems |
| `DecalGeometry` | `mesh, position, orientation, size` | Projects a patch onto a mesh's surface (stickers, signs, damage) |
| `TeapotGeometry` | `size = 50, segments = 10, bottom, lid, body, fitLid, blinn` | The Utah teapot, the classic test object |
| `BoxLineGeometry` | `width, height, depth, widthSegments, heightSegments, depthSegments` | A grid of lines on a box's faces (room outlines in XR examples) |

## Merging and splitting

`'three/addons/utils/BufferGeometryUtils.js'` exports (r187): `mergeGeometries(geoms, useGroups)`, `mergeAttributes`, `mergeVertices(geom, tolerance)`, `mergeGroups`, `toCreasedNormals(geom, creaseAngle)`, `computeMikkTSpaceTangents`, `interleaveAttributes`, `deinterleaveAttribute`, `deinterleaveGeometry`, `deepCloneAttribute`, `estimateBytesUsed(geom)`, `toTrianglesDrawMode`, `computeMorphedAttributes`, `remapAttribute`.

**Merge static parts that share a material** to cut draw calls: bake each part's transform in with `geometry.clone().applyMatrix4(mesh.matrixWorld)` first. All merged geometries must have the same attributes (all indexed or none, same attribute names).

```js
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const parts = studs.map((m) => { m.updateMatrixWorld(); return m.geometry.clone().applyMatrix4(m.matrixWorld); });
const frame = new THREE.Mesh(mergeGeometries(parts), timber);
```

Use instancing instead when the parts are identical (`11-performance.md`).

## Modifiers (add-ons)

`'three/addons/modifiers/'`: `SimplifyModifier` (fewer triangles), `TessellateModifier` (more, for displacement), `EdgeSplitModifier` (hard edges by angle), `CurveModifier` (bend a mesh along a curve: text along a path, a train on tracks).

## Building custom geometry: a worked example

A simple gable roof, as two sloped planes and two triangular ends, from width, length and pitch:

```js
function gableRoof(width, length, pitchDeg) {
  const half = width / 2, rise = Math.tan(THREE.MathUtils.degToRad(pitchDeg)) * half, l = length / 2;
  const p = [
    [-half, 0, -l], [0, rise, -l], [half, 0, -l],     // back gable 0, 1, 2
    [-half, 0, l],  [0, rise, l],  [half, 0, l],      // front gable 3, 4, 5
  ];
  const tri = (a, b, c) => [...p[a], ...p[b], ...p[c]];
  const positions = [
    ...tri(0, 2, 1), ...tri(3, 4, 5),                         // gable ends
    ...tri(0, 1, 4), ...tri(0, 4, 3),                         // left slope
    ...tri(2, 5, 4), ...tri(2, 4, 1),                         // right slope
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.computeVertexNormals();                                   // non-indexed: each face keeps a flat normal
  return g;
}
```

Non-indexed here on purpose: each plane keeps its own crisp normal. If a face looks dark from outside, swap two of its corners.

## Checklist

- Real units (metres) unless there is a reason.
- `bevelEnabled: false` on architecture.
- Segment counts no higher than the camera can see: a background sphere at 32 × 16 is plenty.
- Recompute normals and bounds after editing vertices.
- Share one geometry between many meshes; never create geometry in the frame loop.
- `dispose()` geometry you drop.
