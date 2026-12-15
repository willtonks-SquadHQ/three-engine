# Procedural modelling and generative design

*three.js r187. Noise and sampler APIs checked in `vendor/three/examples/jsm/math/`.*

Procedural means the shape is made by rules and numbers instead of being modelled by hand. It's why this folder can hold hundreds of shapes in a few megabytes: a 40-line `shape.js` can make a thousand-part scaffold, a terrain or a crystal cluster, at any size, in any palette.

## Randomness you can repeat

`Math.random()` gives a different result on every load, so thumbnails and screenshots never match. Use a seeded generator:

```js
function mulberry32(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const rand = mulberry32(42);
const between = (a, b) => a + (b - a) * rand();
const pick = (list) => list[Math.floor(rand() * list.length)];
```

`THREE.MathUtils.seededRandom(seed)` also exists (a simple seeded generator). `new SimplexNoise({ random: rand })` seeds the simplex noise add-on.

Rule for this folder: library shapes use a fixed seed so the gallery thumbnail matches the page.

## Noise

| Add-on | API | Notes |
|---|---|---|
| `SimplexNoise` (`math/SimplexNoise.js`) | `new SimplexNoise(r = Math)`, `noise(x, y)`, `noise3d(x, y, z)`, `noise4d(x, y, z, w)` | Returns −1 to 1. Pass a seeded `{ random }` |
| `ImprovedNoise` (`math/ImprovedNoise.js`) | `new ImprovedNoise()`, `noise(x, y, z)` | Perlin's improved noise; fixed permutation |

Layer octaves for natural detail (fractal Brownian motion):

```js
const simplex = new SimplexNoise({ random: mulberry32(7) });
function fbm(x, z, octaves = 5) {
  let sum = 0, amp = 1, freq = 1, norm = 0;
  for (let i = 0; i < octaves; i++) { sum += simplex.noise(x * freq, z * freq) * amp; norm += amp; amp *= 0.5; freq *= 2; }
  return sum / norm;
}
```

Variants: **ridged** (`1 - Math.abs(noise)`, sharp mountain ridges), **domain warping** (feed noise into the input of noise: swirly marble, eroded terrain), **terracing** (`Math.round(h * steps) / steps`: cut-and-fill pads on a sloping block!).

## Terrain from noise

```js
const size = 40, seg = 200;
const g = new THREE.PlaneGeometry(size, size, seg, seg);
g.rotateX(-Math.PI / 2);
const p = g.attributes.position;
for (let i = 0; i < p.count; i++) p.setY(i, fbm(p.getX(i) * 0.05, p.getZ(i) * 0.05) * 4);
g.computeVertexNormals();
// colour by height and slope with vertex colours, or in a shader
```

A gently sloping residential block: low amplitude, one large-scale tilt (`y += x * 0.04` for a 4% fall), then a flat terraced pad where the house sits (blend towards a constant height inside the footprint with `smoothstep` on distance).

## Building with rules

### Arrays and repetition

The builder shelf is mostly this: a part repeated at a spacing, clipped to a length.

```js
function along(length, spacing, fn) {
  const n = Math.floor(length / spacing);
  for (let i = 0; i <= n; i++) fn(Math.min(i * spacing, length), i);
  if (length - n * spacing > 0.01) fn(length, n + 1);   // closing member at the end
}
along(3.6, 0.45, (x) => addStud(x));   // studs at 450 mm centres along a 3.6 m wall
```

### Grammars (shape grammars, L-systems)

Split a box into floors, floors into bays, bays into a window or a wall panel: the "CityEngine" idea. Each rule takes a box and returns smaller boxes with labels.

```js
function facade(box, rand) {
  const floors = Math.max(1, Math.round(box.h / 3.0));
  return Array.from({ length: floors }, (_, f) => {
    const bays = Math.max(1, Math.round(box.w / 2.4));
    return Array.from({ length: bays }, (_, b) => ({ x: box.x + b * box.w / bays, y: box.y + f * box.h / floors, w: box.w / bays, h: box.h / floors, kind: rand() < 0.7 ? 'window' : 'panel' }));
  }).flat();
}
```

**L-systems** grow trees and plants from rewriting strings (`F → F[+F]F[-F]F`) then drawing them with a turtle: `F` move forward and draw a branch, `+`/`-` turn, `[`/`]` push and pop state. Branch geometry: `CylinderGeometry` segments (instanced) or one `TubeGeometry` per branch along a curve. The WebGPU `TreeGenerator` add-on does a sophisticated version (`14-webgpu-and-tsl.md`).

### Space colonisation, Voronoi, packing

- **Space colonisation**: branches grow towards random attractor points: natural trees, veins, roots, river networks.
- **Voronoi**: cells round random points (cracked mud, stone paving, cell-like facades). Compute in 2D, extrude each cell.
- **Poisson-disc sampling**: random points with a minimum gap: natural scatter for trees, rocks, plants that never overlap.
- **Circle and sphere packing**: bubbles, pebbles, gravel.

### Convex hulls for rocks and crystals

```js
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
const pts = Array.from({ length: 24 }, () => new THREE.Vector3().randomDirection().multiply(new THREE.Vector3(1, 0.7, 0.9)).multiplyScalar(between(0.8, 1.1)));
const rock = new THREE.Mesh(new ConvexGeometry(pts), new THREE.MeshStandardMaterial({ color: '#8a857c', roughness: 0.9, flatShading: true }));
```

Crystals: hulls of points stretched along one axis, clustered at random angles from a common base.

### Marching cubes (blobs, metaballs)

`MarchingCubes(resolution, material, enableUvs = false, enableColors = false, maxPolyCount = 10000)` (add-on): add balls with `addBall(x, y, z, strength, subtract)` (coordinates 0 to 1), `addPlaneX/Y/Z`, then `update()`. Lava lamps, soft organic forms, liquid merging.

### Parametric surfaces

`ParametricGeometry(func(u, v, target), slices, stacks)` with formulas: Klein bottle, Möbius strip (`ParametricFunctions.js` gives `klein`, `plane`, `mobius`, `mobius3d`), seashells, superformula shapes, Boy's surface, Enneper's minimal surface, hyperbolic paraboloid (a saddle roof! `z = (x² − y²) / c`).

### Sweeps and lofts

- `TubeGeometry` sweeps a circle along a curve; `ExtrudeGeometry` with `extrudePath` sweeps any 2D shape (a handrail profile, a gutter, a moulding).
- `LoftGeometry` (new add-on) skins through changing sections: boat hulls, ducts, vases, organic columns.
- `LatheGeometry` spins a profile: balusters, bollards, pots, column bases.

### Curves to play with

`CurveExtras.js` (add-on): `GrannyKnot`, `HeartCurve`, `VivianiCurve`, `KnotCurve`, `HelixCurve`, `TrefoilKnot`, `TorusKnot`, `CinquefoilKnot`, `TrefoilPolynomialKnot`, `FigureEightPolynomialKnot`, `DecoratedTorusKnot4a/4b/5a/5c`. Plus `NURBSCurve` / `NURBSSurface` / `NURBSVolume` for smooth CAD-style surfaces.

## Scattering on surfaces

`MeshSurfaceSampler(mesh).build()` then `sample(position, normal, colour, uv)`; `setWeightAttribute(name)` biases where samples land (more grass where a painted attribute says so). Instance the result for grass, rocks, rivets, screws, moss.

## Generative design principles

- **Constrain the randomness.** Random within tight, designed ranges looks intentional; random over everything looks like noise. Pick 3 sizes, not any size.
- **Hierarchy.** Big forms first, medium detail, then fine texture (like octaves). Most of the read comes from the big forms.
- **Rhythm and break.** Regular repetition with an occasional deliberate exception (one bay taller, one panel coloured) gives interest.
- **Physical plausibility.** Things rest on things; gravity, wear and weathering live on top and edges. A procedural building reads real when its parts obey how buildings are made (`18-builder-3d.md`).
- **Parameters as an interface.** Expose 3 to 6 meaningful parameters (wall length, stud spacing, roof pitch) through `options` so a design or a configurator can change them; hide the rest.
- **Seeds as variations.** Same rules, different seed, a family of related objects: a street of houses, a forest, a quarry of rocks.
