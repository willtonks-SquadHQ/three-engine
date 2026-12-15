# Materials

*three.js r187. Defaults copied from `vendor/three/src/materials/`.*

A material says how a surface responds to light. Pick the cheapest one that gives the look; most of the time that is `MeshStandardMaterial`.

## Which material

| Material | Lighting model | Cost | Use for |
|---|---|---|---|
| `MeshBasicMaterial` | None: flat colour or texture | Cheapest | UI in 3D, unlit signs, backgrounds, wireframes, anything that should glow evenly |
| `MeshLambertMaterial` | Matte (diffuse only, per pixel) | Cheap | Many matte objects on low-end phones |
| `MeshPhongMaterial` | Matte + simple shiny highlight (`specular`, `shininess = 30`) | Cheap | Stylised plastic; old tutorials |
| `MeshToonMaterial` | Banded cartoon shading (`gradientMap`) | Cheap | Cel-shaded, illustration look |
| `MeshMatcapMaterial` | None; reads lighting baked into a "matcap" image by normal direction | Cheapest lit look | Sculpt-style previews, consistent looks with no lights |
| `MeshNormalMaterial` | Colours by normal direction | Cheapest | Debugging; candy-coloured abstract art |
| `MeshDepthMaterial` | Greyscale by distance | Cheap | Depth effects, fog masks |
| `MeshDistanceMaterial` | Distance from a point | Internal | Point-light shadows |
| `MeshStandardMaterial` | Physically based (metalness / roughness) | Medium | **Default for real objects** |
| `MeshPhysicalMaterial` | Standard + clearcoat, glass, sheen, iridescence and more | Highest | Car paint, glass, fabric, soap bubbles, gems |
| `ShadowMaterial` | Only shows shadows (transparent elsewhere) | Cheap | Invisible floor that catches shadows (the viewer's floor) |
| `LineBasicMaterial`, `LineDashedMaterial` | Lines | Cheap | Outlines, plans (`linewidth` is always 1 px in WebGL; use `Line2` for thick lines) |
| `PointsMaterial` | Points | Cheap | Particles (`size`, `sizeAttenuation`) |
| `SpriteMaterial` | Camera-facing quads | Cheap | Labels, glows, billboards |
| `ShaderMaterial`, `RawShaderMaterial` | Your own GLSL | Varies | Anything else (`13-shaders.md`) |

## Shared properties (from `Material`)

| Property | Default | Notes |
|---|---|---|
| `side` | `FrontSide` | `DoubleSide` for thin things seen from both sides (leaves, paper, glass panes); `BackSide` for the inside of a sky sphere |
| `transparent` | `false` | Must be `true` for `opacity < 1` to work |
| `opacity` | `1` | |
| `alphaTest` | `0` | Cut out pixels below this alpha (leaves, fences) with no sorting problems |
| `alphaHash` | `false` | Dithered transparency: no sorting problems, a little grain (good with TAA) |
| `depthWrite` | `true` | Turn off for glows and additive particles |
| `depthTest` | `true` | Turn off to draw on top of everything (labels, gizmos) |
| `blending` | `NormalBlending` | `AdditiveBlending` for light-like effects |
| `vertexColors` | `false` | Use the geometry's `color` attribute |
| `toneMapped` | `true` | `false` keeps a brand colour exact on a `MeshBasicMaterial` |
| `polygonOffset`, `polygonOffsetFactor`, `polygonOffsetUnits` | off | Stop z-fighting on coplanar surfaces |
| `clippingPlanes`, `clipIntersection`, `clipShadows` | off | Cut the object with planes (needs `renderer.localClippingEnabled = true`); great for section views of a building |
| `dithering` | `false` | Hides banding in smooth gradients |
| `visible` | `true` | |
| `forceSinglePass` | `false` | Double-sided transparent objects render twice by default; this forces one pass |
| `shadowSide` | `null` | Which side casts shadows |
| `allowOverride` | `true` | New: `false` makes `scene.overrideMaterial` skip this material |

After changing something that alters the shader (adding a map where there was none, switching `flatShading`, `vertexColors`, `side` in some cases), set `material.needsUpdate = true`.

## MeshStandardMaterial (physically based)

The idea: every real surface is either a **metal** (reflects its colour, no diffuse) or a **dielectric** (wood, plastic, paint, stone: diffuse colour plus a white-ish reflection). Roughness spreads the reflection.

| Property | Default | Range and meaning |
|---|---|---|
| `color` | white | Base colour (albedo). Real albedos are rarely above 0.9 or below 0.03 linear: pure black and pure white look fake |
| `roughness` | **1.0** | 0 = mirror, 1 = chalk. **The default is fully rough**, so new materials look flat until you lower it |
| `metalness` | 0.0 | Use 0 or 1. Values in between are for dirty or transitional surfaces only |
| `emissive`, `emissiveIntensity` | black, 1 | Light the surface gives off (not light cast on others). Above 1 feeds bloom |
| `envMap`, `envMapIntensity`, `envMapRotation` | null, 1 | Per-material environment; usually set `scene.environment` instead |
| `map` | null | Colour texture (sRGB) |
| `roughnessMap`, `metalnessMap` | null | Read from the green and blue channels respectively (glTF packs both in one "ORM" image, AO in red) |
| `normalMap`, `normalScale` | null, (1, 1) | Fake small bumps in lighting. Flip `normalScale.y` if bumps look inverted (DirectX-style maps) |
| `bumpMap`, `bumpScale` | null, 1 | Simpler greyscale bumps |
| `displacementMap`, `displacementScale`, `displacementBias` | null, 1, 0 | Really moves vertices; needs a finely segmented geometry |
| `aoMap`, `aoMapIntensity` | null, 1 | Baked ambient occlusion (crevices darker) |
| `lightMap`, `lightMapIntensity` | null, 1 | Baked lighting |
| `alphaMap` | null | Greyscale transparency |
| `flatShading` | false | Faceted look |
| `wireframe` | false | |
| `fog` | true | Affected by `scene.fog` |

### Starting values that look right

| Surface | color (sRGB) | roughness | metalness | Extra |
|---|---|---|---|---|
| Raw timber (pine) | `#c8a46e` | 0.75 | 0 | wood texture or grain shader |
| Painted plasterboard | `#ece8e1` | 0.9 | 0 | |
| Concrete | `#a9a6a0` | 0.85 | 0 | noisy `roughnessMap` |
| Brick | `#9c4a36` | 0.85 | 0 | texture |
| Glossy plastic | any | 0.25 | 0 | Physical: `clearcoat` 0.3 for extra shine |
| Rubber | `#222` | 0.9 | 0 | |
| Brushed steel | `#c9ccd1` | 0.35 | 1 | `anisotropy` (Physical) |
| Polished chrome | `#ffffff` | 0.05 | 1 | needs an environment |
| Gold | `#ffcf73` | 0.25 | 1 | |
| Copper | `#f2a179` | 0.3 | 1 | |
| Aluminium (Colorbond-like painted) | any | 0.45 | 0 | painted metal is a dielectric |
| Galvanised steel | `#b8bec4` | 0.4 | 1 | mottled `roughnessMap` |

**Metals are black without an environment map.** Always give the scene `scene.environment` (the kit's `studioEnvironment(renderer)` or an HDR from `assets/hdri`) when anything is metallic.

## MeshPhysicalMaterial

Everything in Standard, plus (defaults from `MeshPhysicalMaterial.js`):

| Property | Default | Use |
|---|---|---|
| `clearcoat`, `clearcoatRoughness` | 0, 0 | A clear lacquer layer: car paint, varnished timber, glazed tiles |
| `clearcoatMap`, `clearcoatRoughnessMap`, `clearcoatNormalMap`, `clearcoatNormalScale` | | |
| `ior` | 1.5 | Index of refraction: water 1.33, glass 1.5, diamond 2.42 |
| `reflectivity` | (from ior) | Old name for the same thing; setting it changes `ior` |
| `specularIntensity`, `specularColor` | 1, white | Tint and strength of the dielectric reflection |
| `transmission` | 0 | **Real glass**: light passes through and blurs by roughness. Costs an extra render of the scene behind |
| `thickness` | 0 | Volume thickness for refraction; > 0 bends the background |
| `attenuationColor`, `attenuationDistance` | white, Infinity | Coloured glass and liquids (tint deepens with thickness) |
| `dispersion` | 0 | Rainbow fringes in glass and gems (try 0.1 to 0.5) |
| `sheen`, `sheenColor`, `sheenRoughness` | 0, black, 1 | Velvet and fabric rim glow |
| `iridescence`, `iridescenceIOR`, `iridescenceThicknessMinimum`, `iridescenceThicknessMaximum` | 0, 1.3, 100, 400 | Soap bubbles, oil films, beetle shells. **r187 split `iridescenceThicknessRange` into the min and max properties** (the old array still works through a deprecated setter) |
| `anisotropy`, `anisotropyRotation`, `anisotropyMap` | 0, 0 | Brushed metal, hair, vinyl records |
| `diffuseRoughness` | 0 | **New:** 0 = Lambert diffuse; above 0 uses the EON energy-preserving rough-diffuse model (clay, cloth, the Moon) |
| `retroreflectivity` | 0 | **New:** bounces specular back towards the light: road signs, hi-vis tape, cat's eyes |

Both new properties work in the WebGL renderer (checked in `renderers/shaders/ShaderChunk/lights_physical_pars_fragment.glsl.js`).

### Glass that looks like glass

```js
const glass = new THREE.MeshPhysicalMaterial({
  color: '#ffffff', metalness: 0, roughness: 0.05,
  transmission: 1, thickness: 0.4, ior: 1.5,
  attenuationColor: '#d8f0ea', attenuationDistance: 2,   // a faint green, like float glass edges
});
```

- Needs an environment and something behind it to refract. Against a plain background it looks empty.
- Transmission renders opaque objects into a buffer first; transmissive objects do not see each other. For a window pane in a house model, a cheaper fake is `transparent: true, opacity: 0.25, roughness: 0.05, metalness: 0` on Standard, plus `envMapIntensity` for reflections.
- `transmission` with `side: DoubleSide` costs another pass; use thickness on a single side instead.

## Toon and matcap

```js
// Three-band toon: a tiny gradient texture with NearestFilter.
const bands = new THREE.DataTexture(new Uint8Array([80, 160, 255]), 3, 1, THREE.RedFormat);
bands.minFilter = bands.magFilter = THREE.NearestFilter;
bands.needsUpdate = true;
const toon = new THREE.MeshToonMaterial({ color: '#ff7a3d', gradientMap: bands });
```

A matcap is a picture of a lit sphere; the material looks the normal up in it. Make one at run time by rendering a sphere to a canvas, or draw a radial gradient on a 2D canvas and use it as a `CanvasTexture` (no file needed). Matcaps ignore scene lights, which makes them perfect for consistent thumbnails.

## Using several materials on one mesh

Pass an array: `new THREE.Mesh(boxGeometry, [right, left, top, bottom, front, back])`. Box faces are groups 0 to 5 in that order (+X, −X, +Y, −Y, +Z, −Z). Cylinders: side, top, bottom. Extrusions: front/back caps (group 0) and sides (group 1).

## Sharing and changing

- Share one material between every mesh that looks the same: it is one shader program and fewer state changes.
- To tint copies differently, use `InstancedMesh.setColorAt` or vertex colours, not a material per mesh.
- `material.clone()` before changing a material that came from a model, or every mesh using it changes.
- `material.onBeforeCompile = (shader) => { … }` patches the built-in shader (add wind sway, a dissolve). See `13-shaders.md`. Give it `material.customProgramCacheKey = () => 'my-variant'` if variants differ.

## Transparency sorting

Transparent objects are drawn back to front by object centre, not per triangle. Large intersecting transparent things will sort wrongly. Fixes, in order of preference:

1. Avoid transparency: `alphaTest` for cut-outs, `alphaHash` for soft fades.
2. Split big transparent meshes into smaller ones.
3. Set `renderOrder` by hand.
4. `depthWrite: false` on the transparent material (fine for glows; looks wrong for solid-looking glass).

## Wireframes and outlines

- `wireframe: true` shows every triangle (busy).
- `new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 20), lineMaterial)` shows only real edges: the "architect's model" look.
- `OutlinePass` (post-processing) or the inverted-hull trick (a slightly scaled-up copy with `side: BackSide` and a flat colour) for cartoon outlines.
- `OutlineEffect` (add-on) gives toon outlines for any scene.

## Disposing

`material.dispose()` frees the program reference; textures are separate (`material.map.dispose()`). The kit's `disposeObject(root)` walks a tree and disposes geometries, materials and every texture slot.
