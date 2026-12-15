# Light and shadow

*three.js r187. Defaults copied from `vendor/three/src/lights/`.*

Lighting makes or breaks a scene. A plain shape under good light looks expensive; a detailed model under bad light looks like a screenshot from 2009.

## The lights

| Light | Constructor (r187) | Casts shadows | What it is |
|---|---|---|---|
| `AmbientLight` | `(color, intensity)` | No | Even light from everywhere. Flattens shapes; use sparingly or not at all |
| `HemisphereLight` | `(skyColor, groundColor, intensity)` | No | Sky colour from above, ground colour from below. Cheap, natural outdoor fill |
| `DirectionalLight` | `(color, intensity)` | Yes (orthographic camera) | Parallel rays from far away: the sun. Points from `position` to `target.position` |
| `PointLight` | `(color, intensity, distance = 0, decay = 2)` | Yes (6-sided cube, expensive) | A bare bulb |
| `SpotLight` | `(color, intensity, distance = 0, angle = π/3, penumbra = 0, decay = 2)` | Yes (perspective camera) | A torch or downlight; `penumbra` 0 to 1 softens the edge; `map` projects a texture (gobo) |
| `RectAreaLight` | `(color, intensity, width = 10, height = 10)` | No | A glowing panel: softbox, window, strip light. Only Standard and Physical materials; call `RectAreaLightUniformsLib.init()` once (add-on) |
| `LightProbe` | `(sh = new SphericalHarmonics3(), intensity = 1)` | No | Ambient light captured from an environment (`LightProbeGenerator.fromCubeTexture`, `fromCubeRenderTarget`) |
| `SunLight` (add-on, **new**) | `(color, intensity)` | Yes, cascaded (2 cascades, 1024 each) | Sun for **large** scenes: the shadow follows the camera with sharp near and soft far detail. Has no target: shines from `position` to the origin. Works in `WebGLRenderer` (checked: `WebGLLights.js` handles `isSunLight`) |

`Light` base default intensity is 1, but **lights are physical since r155**: intensity is in candela (point, spot) or lux-like units (directional). The old "intensity 1 everywhere" looks dim. Starting points with Neutral or ACES tone mapping:

| Light | Intensity to try |
|---|---|
| `DirectionalLight` (sun, key) | 2 to 4 |
| `HemisphereLight` (fill) | 0.8 to 1.5 |
| `AmbientLight` | 0.2 to 0.5 (if at all) |
| `PointLight` at 2 m from the subject | 10 to 40 (decay 2 is physically right: light falls off with distance squared) |
| `SpotLight` | 20 to 100, by distance |
| `RectAreaLight` | 3 to 10 |
| Environment only (`scene.environment`) | `scene.environmentIntensity` 0.6 to 1.2 |

Then judge by eye. Scale matters: physical falloff assumes metres, so a scene built in centimetres needs very different numbers.

## Lighting recipes

### Three-point studio (product, object, library shapes)

```js
const key = new THREE.DirectionalLight('#fff4e6', 3);     // warm, from top right front
key.position.set(4, 6, 3);
const fill = new THREE.DirectionalLight('#e6efff', 0.8);  // cool, opposite side, lower
fill.position.set(-5, 2, 2);
const rim = new THREE.DirectionalLight('#ffffff', 2);     // behind, outlines the silhouette
rim.position.set(0, 4, -6);
scene.add(key, fill, rim);
scene.environment = studioEnvironment(renderer);         // reflections (kit.js)
```

Key to fill ratio sets the mood: 4:1 dramatic, 2:1 soft and commercial. Our viewer uses one key directional, a studio environment for fill and reflections, and a shadow-catching floor.

### Outdoor daylight

```js
const sun = new THREE.DirectionalLight('#fff1dc', 3.2);
sun.position.set(30, 45, 20);           // high: midday; low (y ≈ 8): golden hour, longer shadows
const sky = new THREE.HemisphereLight('#bcd7ff', '#7a6a55', 1.2);   // blue sky, earthy ground bounce
scene.add(sun, sky);
```

Golden hour: lower the sun, warm it (`#ffb36b`), cool the hemisphere sky (`#8fa8d8`), drop its intensity. Blue hour: no sun, dim blue hemisphere, warm point lights in windows (emissive panes plus bloom).

### Moody interior

A low hemisphere (0.2), one warm `SpotLight` with `penumbra: 0.6` as a pool of light, emissive lamp shades, fog in the room colour. Darkness is a design tool: what you light is what people look at.

### Australian sun angles (for builder scenes)

In Melbourne (about 38° S) the sun is in the **north**. Noon elevation is about 28° at the winter solstice and 75° at the summer solstice. Facing living areas north is the classic passive-solar point; a sun-study scene can show eaves shading summer sun but letting winter sun in. Compute direction from elevation `e` and azimuth `a` (0 = north, clockwise) with north towards −Z:

```js
const toRad = THREE.MathUtils.degToRad;
sun.position.set(Math.sin(toRad(a)) * Math.cos(toRad(e)), Math.sin(toRad(e)), -Math.cos(toRad(a)) * Math.cos(toRad(e))).multiplyScalar(50);
```

## Shadows

Three switches, all needed:

```js
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;    // default; r186 deprecated PCFSoftShadowMap
light.castShadow = true;
mesh.castShadow = true;                         // things that cast
floor.receiveShadow = true;                     // things that show shadows
```

Shadow map types (r187 constants): `BasicShadowMap` (hard, pixelated), `PCFShadowMap` (soft edges, the default; `light.shadow.radius` widens the blur), `VSMShadowMap` (very soft, can leak light; uses `shadow.radius` and `shadow.blurSamples`). **`PCFSoftShadowMap` was removed in r186**: setting it now warns "PCFSoftShadowMap has been removed. Using PCFShadowMap instead."

### LightShadow properties (defaults)

| Property | Default | What to do |
|---|---|---|
| `mapSize` | 512 × 512 | 1024 or 2048 for a hero object; powers of two |
| `bias` | 0 | Small negative (−0.0005) removes "shadow acne" (striped self-shadowing) |
| `normalBias` | 0 | 0.02 to 0.05 also fixes acne on curved surfaces, with less peter-panning than `bias` |
| `radius` | 1 | Blur for PCF and VSM |
| `blurSamples` | 8 | VSM only |
| `intensity` | 1 | Shadow darkness: 0.6 to 0.8 lets fill light show through, more natural |
| `camera` | Directional: ortho (−5, 5, 5, −5, 0.5, 500); Spot: perspective 50° ; Point: perspective 90° (×6) | |
| `autoUpdate`, `needsUpdate` | true, false | For static scenes set `autoUpdate = false` and `needsUpdate = true` once: shadows drawn once |

### Fitting the directional shadow box

The directional light's shadow camera is a box. Too big and shadows are blurry blocks; too small and shadows are cut off.

```js
const box = new THREE.Box3().setFromObject(subject);
const size = box.getSize(new THREE.Vector3()).length();
const cam = sun.shadow.camera;
cam.left = cam.bottom = -size / 2;
cam.right = cam.top = size / 2;
cam.near = 0.1;
cam.far = size * 3;
sun.target.position.copy(box.getCenter(new THREE.Vector3()));
sun.position.copy(sun.target.position).add(new THREE.Vector3(1, 1.6, 0.8).normalize().multiplyScalar(size * 1.5));
scene.add(sun.target);      // the target must be in the scene for its matrix to update
cam.updateProjectionMatrix();
```

`kit/viewer.js` fits this automatically. Check with `scene.add(new THREE.CameraHelper(sun.shadow.camera))`.

For big outdoor scenes (a street, a site), use the `SunLight` add-on (cascaded shadows), or `CSM` (older cascaded add-on, in `examples/jsm/csm/`, `new CSM({ maxFar, cascades = 3, shadowMapSize = 2048, lightDirection, camera, parent })` and `csm.setupMaterial(material)` per material).

### Shadow-catching floor

```js
const floor = new THREE.Mesh(new THREE.CircleGeometry(10, 64), new THREE.ShadowMaterial({ opacity: 0.25 }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
```

Invisible except for the shadow: the object floats over the page background. For a softer, fake contact shadow with no shadow map at all: render the object from below into a render target with a depth material, blur it twice, and show it on a plane (the "contact shadow" pattern), or simply put a radial-gradient `CanvasTexture` on a plane under the object (cheap, convincing for still products).

## Baked light and ambient occlusion

- Ambient occlusion darkens creases where light can't reach; it's what makes renders feel solid.
- Models from Poly Haven and Khronos often ship an `aoMap` (glTF's occlusion texture): three.js uses it automatically on `uv` (r152+; earlier versions needed `uv2`).
- Real-time AO: `GTAOPass`, `SAOPass`, `SSAOPass` (post-processing, `12-post-processing.md`). Costly; skip on phones.
- `ProgressiveLightMap` (add-on) bakes soft shadows into a light map over a few seconds in the browser: nice for a still showroom.
- `lighting/LightProbeGrid` (new add-on) places a grid of light probes for indirect light in a room; advanced.

## Light and the environment

Most of a physically based object's look comes from what it reflects. An environment map gives:

- reflections on metal and gloss,
- soft fill light from every direction (image-based lighting),
- matching mood with no extra lights.

Options (`08-environment-and-sky.md`): `RoomEnvironment` (a built-in studio room, no file), `ColorEnvironment` (flat colour), an HDR file from `assets/hdri/` through `loadHDR`, or a scene of your own run through `PMREMGenerator.fromScene`.

## Common problems

| Symptom | Cause | Fix |
|---|---|---|
| Everything black | Lit material, no light or environment | Add a hemisphere light or `scene.environment` |
| Metal looks black or grey plastic | No environment | Add one |
| Stripes across lit faces | Shadow acne | `shadow.bias = -0.0005` or `normalBias = 0.03` |
| Shadow floats away from the object | Bias too big ("peter panning") | Lower bias, use `normalBias` |
| Blocky shadows | Shadow box far too big, or `mapSize` too small | Fit the box; raise `mapSize` |
| Shadow cut off on one side | Box too small or target not updated | Fit the box; `scene.add(light.target)` |
| Washed out, flat | Ambient too high; no tone mapping | Drop ambient; use `NeutralToneMapping` or `ACESFilmicToneMapping` |
| Light pops in and out on phones | Too many lights hit the shader limit | Fewer lights; bake; use emissive instead |

Every light in the scene is a cost on every lit pixel. Prefer: one directional (shadows), one hemisphere, an environment map, emissive materials for anything that just needs to look lit.
