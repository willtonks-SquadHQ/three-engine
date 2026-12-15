# Environment, sky and atmosphere

*three.js r187. Checked in `src/extras/PMREMGenerator.js`, `src/scenes/`, `examples/jsm/environments/` and `examples/jsm/objects/`.*

## Two different jobs

| Property | What it does |
|---|---|
| `scene.environment` | Lights and reflects on every Standard and Physical material (image-based lighting). Nothing visible by itself |
| `scene.background` | What you see behind everything: a `Color`, a texture, or an environment |

They can be the same image, or different (a studio environment for lighting with a flat brand colour behind).

Scene settings (defaults from `src/scenes/Scene.js`): `backgroundBlurriness` (0: set 0.05 to 0.3 to soften an HDR behind a product), `backgroundIntensity` (1), `backgroundRotation` (Euler), `environmentIntensity` (1), `environmentRotation` (Euler: turn the reflections to put the bright window where you want the highlight).

## PMREM: why environments go through a generator

A raw image can't be used for rough reflections directly. `PMREMGenerator` pre-blurs it into a set of levels (one per roughness). `scene.environment` accepts an equirectangular texture and does this for you, but making it explicitly lets you control and dispose it.

`new THREE.PMREMGenerator(renderer)` methods (r187): `fromScene(scene, sigma = 0, near = 0.1, far = 100, options = {})`, `fromEquirectangular(texture, renderTarget = null)`, `fromCubemap(cubemap, renderTarget = null)`, `compileEquirectangularShader()`, `compileCubemapShader()`, `dispose()`. Each returns a render target; use `.texture`.

## Environment options, cheapest first

### 1. RoomEnvironment (no file)

A built-in grey room with bright panels: the standard "product studio" look.

```js
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
pmrem.dispose();
```

The kit's `studioEnvironment(renderer, blur = 0.04)` does exactly this (it is `async`: `await` it).

### 2. ColorEnvironment (no file)

`new ColorEnvironment(color = 0xffffff)`: a flat-coloured world. Even light, tinted reflections. Good for stylised looks.

### 3. Your own light scene (no file)

Build a little scene of emissive boxes and planes (a softbox above, a strip light at the side, a warm floor bounce), then `pmrem.fromScene(thatScene)`. This is how to get a branded reflection look: panels in palette colours.

```js
const room = new THREE.Scene();
const panel = (w, h, colour, intensity, pos, look) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: colour }));
  m.material.color.multiplyScalar(intensity);   // brighter than 1 is fine: it is HDR
  m.position.copy(pos); m.lookAt(look); room.add(m);
};
panel(6, 2, '#ffffff', 6, new THREE.Vector3(0, 5, 0), new THREE.Vector3(0, 0, 0));
panel(1, 4, '#ffd3b0', 3, new THREE.Vector3(-5, 2, 0), new THREE.Vector3(0, 2, 0));
panel(1, 4, '#b8d4ff', 2, new THREE.Vector3(5, 2, 0), new THREE.Vector3(0, 2, 0));
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(room, 0.03).texture;
```

`DebugEnvironment` (add-on) is a test room with coloured walls.

### 4. HDR image (file from `assets/hdri/`)

Real-world light: a sunny courtyard, an overcast sky, a studio with softboxes. Poly Haven's HDRIs are CC0. Use 1k for lighting only, 2k if it is also the visible background.

```js
import hdrUrl from 'asset:hdri/overcast-field/overcast_field_1k.hdr';
import { loadHDR } from '../../../kit/kit.js';
const { env, background } = await loadHDR(hdrUrl, renderer);   // HDRLoader then PMREM
scene.environment = env;
scene.background = background;          // or leave the page colour behind
scene.backgroundBlurriness = 0.15;
```

Use `HDRLoader` (r180); `RGBELoader` is the deprecated old name. `UltraHDRLoader` reads JPEG gain-map HDRs (much smaller files). `EXRLoader` reads `.exr`.

### 5. GroundedSkybox (sit a model in a photographed place)

`new GroundedSkybox(map, height, radius, resolution = 128)`: projects an HDR onto a dome with a flat floor, so a car or a house seems to stand on the ground in the photo instead of floating in a sphere. `height` is the camera's height above the floor when the photo was taken (often 1.5 to 15 m); tune by eye.

## Sky (physical daylight, no file)

The `Sky` add-on draws an atmospheric sky (Preetham model) with clouds in recent releases.

```js
import { Sky } from 'three/addons/objects/Sky.js';
const sky = new Sky();
sky.scale.setScalar(10000);
scene.add(sky);
const u = sky.material.uniforms;
u.turbidity.value = 2;             // haze: 2 clear, 10 hazy
u.rayleigh.value = 1;              // blue scattering; higher = deeper blue and redder sunsets
u.mieCoefficient.value = 0.005;
u.mieDirectionalG.value = 0.8;     // sun glow tightness
u.cloudCoverage.value = 0.4;       // newer uniforms: cloudScale, cloudSpeed, cloudCoverage, cloudDensity, cloudElevation, time
const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 20), THREE.MathUtils.degToRad(180));
u.sunPosition.value.copy(sunDir);
sunLight.position.copy(sunDir).multiplyScalar(50);
```

Uniform defaults (from `Sky.js`): turbidity 2, rayleigh 1, mieCoefficient 0.005, mieDirectionalG 0.8, cloudScale 0.0002, cloudSpeed 0.00002, cloudCoverage 0.4, cloudDensity 0.4, cloudElevation 0.5, showSunDisc 1, time 0.

The sky can also light the scene: render it into an environment with `pmrem.fromScene(skyScene)` after hiding the sun disc (`showSunDisc.value = false`), then show it again. The sky needs tone mapping (it is HDR) and `renderer.toneMappingExposure` around 0.5.

`SkyMesh` is the WebGPU version (r182 deprecated its `isSky` flag).

## Fog

| Class | Constructor | Look |
|---|---|---|
| `THREE.Fog` | `(color, near = 1, far = 1000)` | Linear: clear until `near`, solid at `far`. Easy to control |
| `THREE.FogExp2` | `(color, density = 0.00025)` | Exponential: more natural haze. Density 0.02 to 0.1 for a room-scale scene |

- **Match the fog colour to `scene.background`** (or the page colour) so objects fade into the background, not into a grey wall.
- Fog hides the edge of the world: a big ground plane with fog has no visible horizon.
- Fog is per material (`material.fog = true` by default); `ShaderMaterial` needs `fog: true` and the fog chunks.
- Height fog, god rays and volumetric light are shader or post-processing work (`13-shaders.md`, `12-post-processing.md`).

## Water and mirrors

| Add-on | Constructor | Notes |
|---|---|---|
| `Reflector` | `(geometry, { color = 0x7f7f7f, textureWidth = 512, textureHeight = 512, clipBias = 0, shader, multisample = 4 })` | A real mirror: renders the scene again from the mirrored camera. One extra render per mirror |
| `Refractor` | `(geometry, options)` | See-through distorted glass or water |
| `Water` | `(geometry, options)` | Ocean with reflections and waves. Needs a tiling **normal map** (`waterNormals`, a texture: the three.js repo's `waternormals.jpg` is not in npm; draw one procedurally or fetch a CC0 water normal map). Uniforms: `time`, `size`, `distortionScale` (20), `sunColor`, `sunDirection`, `waterColor`, `alpha` |
| `Water2` | `(geometry, options)` | Calmer water with flow maps (also needs normal textures) |
| `ReflectorForSSRPass` | | Floor for screen-space reflections |

Cheap water without add-ons: a plane with `MeshPhysicalMaterial({ color, roughness: 0.05, transmission: 0.6, thickness: 1 })` and a moving procedural normal map, or a vertex-displaced plane in a shader.

## Atmosphere as design

- **Depth cues:** fog, colour fading to blue with distance (aerial perspective), lower contrast far away. They make scale read.
- **Time of day:** the sky's sun angle, fog colour, hemisphere colours and exposure change together. Keep a table of presets (dawn, noon, dusk, night) and lerp between them for a time-of-day slider.
- **Background:** for library thumbnails, a calm flat or softly graded background beats an HDR photo; the object is the subject. For designs, an atmosphere sells the scene.
- **Ground:** something to stand on (shadow floor, grid, reflector, terrain) anchors an object. Floating objects look like icons, grounded ones look real.
