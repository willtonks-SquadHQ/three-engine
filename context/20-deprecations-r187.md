# Deprecations and changes in r187

*Every `@deprecated` note and deprecation warning in `vendor/three/src/` and `vendor/three/examples/jsm/` (r187), grepped 15 December 2026. Old tutorials, Stack Overflow answers and AI-written code often use the old names: they still mostly run but print warnings, and `tools/thumbs.py` fails a page on any three.js warning.*

## WebGL renderer and core (what matters most here)

| Old | Since | Write instead | What happens if you use the old one |
|---|---|---|---|
| `new THREE.Clock()` | r183 | `new THREE.Timer()`; `timer.connect(document)`; each frame `timer.update(stamp)`, `getDelta()`, `getElapsed()` | Warns "Clock: This module has been deprecated. Please use THREE.Timer instead." |
| `renderer.shadowMap.type = THREE.PCFSoftShadowMap` | r186 | `THREE.PCFShadowMap` (soft already; `shadow.radius` widens) or `VSMShadowMap` | Warns "PCFSoftShadowMap has been removed. Using PCFShadowMap instead." |
| `MeshPhysicalMaterial.iridescenceThicknessRange = [a, b]` | **r187** | `iridescenceThicknessMinimum = a; iridescenceThicknessMaximum = b` | Deprecated setter still works, warns |
| `Matrix3.scale()`, `.rotate()`, `.translate()` | r185 | `makeScale()`, `makeRotation()`, `makeTranslation()` | Warns |
| `THREE.Source`, `isSource` | r186 | `THREE.TextureSource`, `isTextureSource` | Deprecated alias |
| GLSL `inverseTransformDirection()` in custom shaders | r185 | `transformDirectionByInverseViewMatrix()` | A `#define` alias, works for now |

Older removals that still appear in tutorials (no longer in r187 at all): `THREE.Geometry`, `renderer.outputEncoding` and `texture.encoding` (use `outputColorSpace` / `colorSpace`), `renderer.physicallyCorrectLights` (always physical now), `examples/js/` global scripts, `uv2` for AO maps (AO uses `uv` or `channel`), `ImageUtils.loadTexture`. See `06-skills/three-engine/references/gotchas.md` for the full "old habit" table.

## Loaders and add-ons

| Old | Since | Write instead | Notes |
|---|---|---|---|
| `RGBELoader` | r180 | `HDRLoader` (same API) | `RGBELoader.js` is a deprecated re-export |
| `USDZLoader` | r179 | `USDLoader` | Deprecated re-export |
| `VTKLoader` | | glTF | **Removed in r194** (loader warns) |
| `LWOLoader` | | glTF | **Removed in r195** (loader warns) |
| `DRACOLoader.setDecoderConfig()` | | nothing (the WASM decoder is chosen automatically) | **Removed in r194** |
| `SVGLoader.createShapes(path)` | r185 | `path.toShapes(true)` | |
| `KTX2Loader.detectSupportAsync()` | r181 | `await renderer.init()` then `detectSupport(renderer)` | WebGPU renderer only |
| `VOXLoader` result as an array, `VOXMesh` | | `result.chunks`, `buildMesh()` | |
| `DRACOExporter.parse()` | | `parseAsync()` | |
| `FirstPersonControls.handleResize()` | r184 | nothing: no longer needed | |
| `SkyMesh.isSky` | r182 | `isSkyMesh` | WebGPU sky |
| `GTAONode` distance-model options | r186 | the new "Quadratic Ray Stepping" model has no such options | WebGPU |

## WebGPU renderer and TSL

| Old | Since | Write instead |
|---|---|---|
| `renderer.renderAsync()`, `computeAsync()`, `clearAsync()`, `clearColorAsync()`, `clearDepthAsync()`, `clearStencilAsync()`, `hasFeatureAsync()`, `initTextureAsync()` | r181 | `await renderer.init()` once, then the sync methods (`render()`, `clear()`…) |
| `PMREMGenerator.fromSceneAsync()`, `fromEquirectangularAsync()`, `fromCubemapAsync()` | r181 | `await renderer.init()`, then the sync methods |
| `QuadMesh.renderAsync()`, `RenderPipeline.renderAsync()` | r181 | `render()` |
| `THREE.PostProcessing` | r183 | `THREE.RenderPipeline` |
| `node.label(name)` | r179 | `node.setName(name)` |
| `cache()` | r181 | `isolate()` |
| `directionToColor()` / `colorToDirection()` | r185 | `packNormalToRGB()` / `unpackRGBToNormal()` |
| `directionToFaceDirection()` | r185 | `negateOnBackSide()` |
| `PassNode.setResolution()` / `getResolution()` | r181 | `setResolutionScale()` / `getResolutionScale()` |
| `ReflectorNode` `resolution` | r180 | `resolutionScale` |
| `GaussianBlurNode` `resolution` (a vector) | r180 | `resolutionScale` (a number) |
| `premultipliedGaussianBlur()` | r180 | `gaussianBlur(…, { premultipliedAlpha: true })` |
| `PI2` (TSL constant) | r181 | `TWO_PI` (or `PI.mul(2)`) |
| `Line2NodeMaterial.lineColorNode` | r185 | `colorNode` |
| `TempNode` as a base class | | extend `Node` |
| `NodeLibrary.addLight()` / `getLightNodeClass()` | **r187** | `Light.registerNode(NodeClass)` (e.g. `SunLight.registerNode(SunLightNode)`) |

## New in recent releases (worth knowing, all checked in r187)

| What | Where | Notes |
|---|---|---|
| `THREE.Timer` | core | Replaces `Clock`; pauses with the page |
| `SunLight` with cascaded shadows | `addons/lights/SunLight.js` | Works with `WebGLRenderer` |
| `MeshPhysicalMaterial.diffuseRoughness`, `.retroreflectivity` | core | EON rough diffuse; road-sign style retroreflection; both in WebGL |
| `LoftGeometry` | `addons/geometries/` | Surfaces through changing cross-sections |
| `TorusGeometry` `thetaStart`, `thetaLength` | core | Cut the tube cross-section |
| `WebGLRenderer({ reversedDepthBuffer, outputBufferType })` | core | Depth precision; half-float output |
| `renderer.setNodesHandler(new WebGLNodesHandler())` | `addons/tsl/WebGLNodesHandler.js` | TSL node materials in the WebGL renderer (experimental) |
| `HTMLTexture` and `InteractionManager` | core / `addons/interaction/` | Live HTML as a texture via the experimental HTML-in-canvas browser feature |
| Gaussian splats | `addons/objects/GaussianSplat.js`, splat loaders | Photoreal captured scenes |
| Generators (tree, terrain, forest, city) | `addons/generators/` | WebGPU node materials |
| `KHR_materials_diffuse_roughness` | `GLTFLoader` | glTF materials carry the new diffuse roughness |
| `InterpolateBezier` | core animation | Bezier keyframe interpolation |
| Lighting add-ons | `addons/lighting/` | Clustered and dynamic lights, light probe grids, voxel GI |

## How to re-check after a vendor update

```
grep -n "REVISION = " 07-three-engine/vendor/three/src/constants.js
grep -rn "@deprecated" 07-three-engine/vendor/three/src 07-three-engine/vendor/three/examples/jsm | wc -l
python3 -I 07-three-engine/tools/addons_catalogue.py      # refresh the catalogue and its deprecation count
python3 -I 07-three-engine/tools/build.py && python3 -I 07-three-engine/tools/thumbs.py   # every page, failing on warnings
```

Then update this file and `06-skills/three-engine/references/gotchas.md`.
