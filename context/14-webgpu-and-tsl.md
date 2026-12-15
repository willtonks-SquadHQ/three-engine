# WebGPU and TSL

*three.js r187. Build files in `vendor/three/build/`: `three.module.js` (WebGL, 0.66 MB) and `three.core.js` (shared, 1.47 MB); `three.webgpu.js` (1.35 MB) and `three.tsl.js` (1.07 MB) for WebGPU; `three.webgpu.nodes.js` (2.39 MB, a single-file variant).*

## What it is

- **WebGPU** is the newer browser graphics API (after WebGL). Faster for many objects, has **compute shaders**, better multi-threaded design. Supported in Chrome and Edge (desktop and Android), Safari 26+ and Firefox (recent versions, rolling out).
- **`WebGPURenderer`** is three.js's renderer for it. **It falls back to WebGL 2 automatically** when WebGPU isn't available, so one code path runs everywhere.
- **Node materials and TSL**: with this renderer, materials are graphs of nodes, written in **TSL (three.js Shading Language)**, plain JavaScript functions that compile to WGSL (WebGPU) or GLSL (WebGL fallback). No string shaders.

## When to use it in this folder

| Use `WebGLRenderer` (`three`) | Use `WebGPURenderer` (`three/webgpu`) |
|---|---|
| Library shapes and most designs (the viewer and kit are WebGL) | Compute-heavy designs: 100k+ particles simulated on the GPU, flocking, cloth |
| Anything using `EffectComposer` passes | Node post-processing (`RenderPipeline`, SSGI, TRAA, god rays) |
| Smaller pages (the WebGL build is about 2.1 MB) | The add-on **generators** (`CityGenerator`, `TerrainGenerator`, `ForestGenerator`, `TreeGenerator`), which use node materials |
| Maximum compatibility with old tutorials | Materials written in TSL |

A WebGPU page packs `three.core.js` + `three.webgpu.js` + `three.tsl.js`: about 3.9 MB before assets. `tools/pack.py` maps `three/webgpu` and `three/tsl` to those build files.

**Experimental bridge (r187):** `WebGLRenderer` can run node materials through `renderer.setNodesHandler(new WebGLNodesHandler())` (`three/addons/tsl/WebGLNodesHandler.js`). It imports `three/webgpu` and `three/tsl` too, so the page is as big as a WebGPU page. Test any page that relies on it.

## Starting a WebGPU scene

```js
import * as THREE from 'three/webgpu';
import { color, positionLocal, sin, time, uniform, mix, uv } from 'three/tsl';

const renderer = new THREE.WebGPURenderer({ antialias: true });
await renderer.init();                     // r181: await init(), then use the sync methods
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(w, h, false);
renderer.setAnimationLoop(() => renderer.render(scene, camera));
```

Since r181 the `*Async` methods (`renderAsync`, `computeAsync`, `clearAsync`, `PMREMGenerator.fromSceneAsync`…) are deprecated: call `await renderer.init()` once, then the normal sync versions.

`renderer.backend.isWebGPUBackend` says which backend you got. Force WebGL 2 for testing with `new WebGPURenderer({ forceWebGL: true })`.

## TSL in five minutes

```js
const tint = uniform(new THREE.Color('#ff7a3d'));
const material = new THREE.MeshStandardNodeMaterial();
material.colorNode = mix(tint, color('#1a1d24'), uv().y);              // gradient up the object
material.positionNode = positionLocal.add(positionLocal.normalize().mul(sin(time.mul(2)).mul(0.05)));  // breathing
material.roughnessNode = uv().x.mul(0.8).add(0.1);
```

- Every value is a node: `float(1)`, `vec3(…)`, `color('#hex')`, `uniform(value)`, `texture(tex, uv())`, `attribute('aSeed')`.
- Maths are methods: `.add() .sub() .mul() .div() .pow() .mix() .clamp() .sin()…` or functions `add(a, b)`.
- Built-ins: `positionLocal`, `positionWorld`, `normalLocal`, `normalWorld`, `normalView`, `uv()`, `time`, `cameraPosition`, `screenUV`, `viewportSize`, `instanceIndex`.
- Write functions with `Fn(([a, b]) => …)`; branches with `If(cond, () => …).Else(() => …)`; loops with `Loop(n, ({ i }) => …)`.
- Node material slots: `colorNode`, `opacityNode`, `positionNode`, `normalNode`, `emissiveNode`, `roughnessNode`, `metalnessNode`, `outputNode`, `fragmentNode`, `vertexNode`, plus Physical ones (`clearcoatNode`, `transmissionNode`…).
- MaterialX noise is built in: `mx_noise_float`, `mx_fractal_noise_float`, `mx_worley_noise_float`, `mx_cell_noise_float`; also `hash`, `triNoise3D`.

### r187 TSL renames to know

| Old | New |
|---|---|
| `node.label(name)` | `node.setName(name)` |
| `cache()` | `isolate()` |
| `directionToColor` / `colorToDirection` | `packNormalToRGB` / `unpackRGBToNormal` |
| `directionToFaceDirection` | `negateOnBackSide` |
| `PassNode.setResolution` | `setResolutionScale` |
| `ReflectorNode.resolution`, `GaussianBlurNode.resolution` | `resolutionScale` |
| `PostProcessing` | `RenderPipeline` (r183) |
| `NodeLibrary.addLight` / `getLightNodeClass` | `Light.registerNode(NodeClass)` (r187) |

## Compute shaders

```js
import { Fn, instanceIndex, storage, float, vec3, hash, time } from 'three/tsl';
const count = 200_000;
const positions = new THREE.StorageInstancedBufferAttribute(count, 3);
const pos = storage(positions, 'vec3', count);
const update = Fn(() => {
  const p = pos.element(instanceIndex);
  p.y.addAssign(float(0.01).add(hash(instanceIndex).mul(0.02)));
  p.y.assign(p.y.mod(10));
})().compute(count);
renderer.setAnimationLoop(() => { renderer.compute(update); renderer.render(scene, camera); });
```

Then draw them with a `SpriteNodeMaterial` or an instanced mesh whose `positionNode` reads `pos.element(instanceIndex)`. This is what makes million-particle scenes run on a laptop.

`three/addons/gpgpu/` adds `BitonicSort` and `CountingSort` for GPU sorting (transparent particles, splats).

## Node post-processing

```js
import { pass, mrt, output, emissive } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
const pipeline = new THREE.RenderPipeline(renderer);
const scenePass = pass(scene, camera);
pipeline.outputNode = scenePass.add(bloom(scenePass, 0.4, 0.5, 0.85));
renderer.setAnimationLoop(() => pipeline.render());
```

Nodes in `three/addons/tsl/display/` (r187): AfterImage, Anaglyph, BilateralBlur, BleachBypass, Bloom, boxBlur, ChromaticAberration, CRT, Denoise, depthAwareBlend/Blur, DepthOfField, DotScreen, Film, FSR1, FXAA, GaussianBlur, Godrays, GTAO, hashBlur, ImportanceSampledEnvironment, lensDirt, Lensflare, Lut3D, MotionBlur, OITPass, Outline, ParallaxBarrier, Pixelation, radialBlur, RecurrentDenoise, Retro, RGBShift, Sepia, Shape, Sharpen, SMAA, SobelOperator, SSAA, SSAO, SSGI, SSR, SSS, Stereo, TAAU, TemporalReproject, TRAA, Transition. Also `tsl/lighting/`, `tsl/shadows/`, `tsl/math/`, `tsl/utils/`.

## The generators (WebGPU add-ons, new)

`three/addons/generators/` builds whole procedural worlds with node materials:

| Generator | What it makes |
|---|---|
| `TreeGenerator(material)` | A tree's trunk and branches as one geometry, from a seed; fluent setters (`setSeed`, `setLevels`, `setChildren`…); add foliage yourself |
| `TerrainGenerator({ seed })` | A mountain range with erosion, grass/rock/snow material; `sampleHeight(x, z)`, `sampleSlope(x, z)` |
| `ForestGenerator({ count })` | Hundreds of thousands of instanced trees placed on a terrain by altitude and slope |
| `CityGenerator({ seed })` | City blocks of towers (`city/SkyscraperGenerator`) with sidewalks, streetlights, benches, hydrants, trash cans, traffic lights, street trees, cars and people (`city/*Generator.js`) |

All MIT (part of three.js). They need `WebGPURenderer` (or the experimental WebGL bridge). Good material for big "world" designs; the city's people and cars are generic low-poly shapes, but keep Will's TradiePitch rule in mind if any of this goes in a pitch: no people, vehicles or machines there.

## Lights and shadows in WebGPU

Same light classes. Extra: `IESSpotLight` (real fitting distributions), `ProjectorLight` (project a texture), `SunLight` with `SunLightNode`/`SunShadowNode` (register with `SunLight.registerNode(SunLightNode)`), clustered and dynamic lighting (`lighting/ClusteredLighting.js`, `DynamicLighting.js`) for hundreds of lights, voxel global illumination (`lighting/vxgi/`), `TileShadowNode`, `CSMShadowNode`.

## Caveats

- WebGPU pages can't use `ShaderMaterial` GLSL strings (write TSL or use `transpiler/` to convert).
- `EffectComposer` passes don't work; use node post-processing.
- Some add-ons exist in two flavours (`LightProbeHelper` / `LightProbeHelperGPU`, `CurveModifier` / `CurveModifierGPU`, `Water2` / `Water2Mesh`, `Lensflare` / `LensflareMesh`, `Sky` / `SkyMesh`): pick the one for your renderer.
- Headless thumbnail capture: `tools/thumbs.py` runs Chrome with the GPU on; WebGPU may still fall back to WebGL in headless mode, which is fine (same picture).
