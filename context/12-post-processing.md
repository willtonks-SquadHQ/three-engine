# Post-processing

*three.js r187. Pass constructors copied from `vendor/three/examples/jsm/postprocessing/`.*

Post-processing renders the scene into a texture, then runs full-screen effects over it: glow, depth of field, ambient occlusion, colour grading, film grain. It is how a scene goes from "WebGL demo" to "film still", and it roughly doubles the cost of a frame. Use it on designs, not on every library shape.

## The chain

```js
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(w, h), 0.4, 0.5, 0.85));
composer.addPass(new OutputPass());              // ALWAYS last: tone mapping + sRGB conversion

api.onResize.push((w, h) => { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); });
api.render = () => composer.render();            // the kit calls this instead of renderer.render
```

Rules:

- **`OutputPass` last.** Without it the image is dark and flat (still linear) and tone mapping is skipped. The renderer's `toneMapping` setting is applied there.
- Passes before `OutputPass` work in linear HDR (half-float targets by default), so bloom sees real highlight brightness.
- Renderer `antialias` does nothing inside a composer. Add `SMAAPass` or `FXAAPass` (after `OutputPass` for FXAA, which expects sRGB), or render the first pass multisampled: `new EffectComposer(renderer, new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }))`.
- A composer needs a solid background (`scene.background`) for bloom to look right; a transparent canvas gives dark halos.

## The passes in r187

| Pass | Constructor | Effect | Cost |
|---|---|---|---|
| `RenderPass` | `(scene, camera, overrideMaterial = null, clearColor = null, clearAlpha = null)` | Draws the scene (always first) | Scene |
| `OutputPass` | `()` | Tone mapping and colour space (always last) | Tiny |
| `UnrealBloomPass` | `(resolution, strength = 1, radius, threshold)` | Glow around bright areas | Medium |
| `BloomPass` | `(strength = 1, kernelSize = 25, sigma = 4)` | Older, simpler bloom | Medium |
| `BokehPass` | `(scene, camera, { focus = 1, aperture = 0.025, maxblur = 1 })` | Depth of field: blur by distance from focus | High |
| `GTAOPass` | `(scene, camera, width = 512, height = 512, parameters, aoParameters, pdParameters)` | Ground-truth ambient occlusion: contact darkening. `output` picks what to show (`GTAOPass.OUTPUT.Default`, `.Denoise`, `.AO`…), `blendIntensity` (1) | High |
| `SAOPass` | `(scene, camera, resolution = Vector2(256, 256))` | Scalable AO | High |
| `SSAOPass` | `(scene, camera, width = 512, height = 512, kernelSize = 32)` | Classic screen-space AO | High |
| `SSRPass` | `({ renderer, scene, camera, width = 512, height = 512, selects = null, bouncing = false, groundReflector = null })` | Screen-space reflections (wet floors) | Very high |
| `OutlinePass` | `(resolution, scene, camera, selectedObjects)` | Glowing outline around selected objects. `visibleEdgeColor`, `hiddenEdgeColor`, `edgeStrength` (3), `edgeThickness` (1), `edgeGlow` (0), `pulsePeriod` (0) | Medium |
| `SMAAPass` | `()` | Antialiasing, good quality | Low |
| `FXAAPass` | `()` | Antialiasing, cheap, softer | Low |
| `TAARenderPass` | `(scene, camera, clearColor, clearAlpha)` | Temporal antialiasing for still cameras (very clean stills) | Medium |
| `SSAARenderPass` | `(scene, camera, clearColor = 0, clearAlpha = 0)` | Supersampling: renders several times (`sampleLevel`) | Very high; great for thumbnails |
| `FilmPass` | `(intensity = 0.5, grayscale = false)` | Grain and scanlines | Low |
| `AfterimagePass` | `(damp = 0.96)` | Motion trails | Low |
| `GlitchPass` | `(dt_size = 64)` | Digital glitch bursts | Low |
| `DotScreenPass` | `(center, angle, scale)` | Halftone dots | Low |
| `HalftonePass` | `(params)` | CMYK halftone print look | Low |
| `RenderPixelatedPass` | `(pixelSize, scene, camera, options = {})` | Crisp pixel-art render with edge highlights | Low |
| `RenderTransitionPass` | `(sceneA, cameraA, sceneB, cameraB)` | Wipe or dissolve between two scenes (with a texture mask) | 2 scenes |
| `LUTPass` | `(options = {})` | Colour grading with a 3D LUT (`LUTCubeLoader`) | Low |
| `ShaderPass` | `(shader, textureID = 'tDiffuse')` | Any full-screen shader (see below) | Varies |
| `TexturePass`, `CubeTexturePass`, `ClearPass`, `MaskPass`, `SavePass` | | Plumbing | |

### ShaderPass with the bundled shaders

`three/addons/shaders/` has ready-made full-screen shaders for `ShaderPass`: `VignetteShader`, `RGBShiftShader` (chromatic aberration), `HueSaturationShader`, `BrightnessContrastShader`, `ColorCorrectionShader`, `ExposureShader`, `SepiaShader`, `BleachBypassShader`, `TechnicolorShader`, `LuminosityShader`, `SobelOperatorShader` (edge detection), `FreiChenShader`, `KaleidoShader`, `MirrorShader`, `HorizontalTiltShiftShader` / `VerticalTiltShiftShader` (miniature look), `HorizontalBlurShader` / `VerticalBlurShader`, `TriangleBlurShader`, `FocusShader`, `DotScreenShader`, `HalftoneShader`, `FilmShader`, `DigitalGlitch`, `ToonShader`, `GammaCorrectionShader`, `ACESFilmicToneMappingShader`, `OutputShader`, `CopyShader`, `FXAAShader`, `SMAAShader`, `BokehShader`, `BokehShader2`, `DOFMipMapShader`, `SSAOShader`, `SAOShader`, `GTAOShader`, `SSRShader`, `PoissonDenoiseShader`, `DepthLimitedBlurShader`, `UnpackDepthRGBAShader`, `VelocityShader`, `AfterimageShader`, `ConvolutionShader`, `LuminosityHighPassShader`, `NormalMapShader`, `SubsurfaceScatteringShader`, `VolumeShader`, `WaterRefractionShader`, `ColorifyShader`, `BasicShader`, `BlendShader`.

```js
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { VignetteShader } from 'three/addons/shaders/VignetteShader.js';
const vignette = new ShaderPass(VignetteShader);
vignette.uniforms.offset.value = 1.0;
vignette.uniforms.darkness.value = 1.1;
composer.addPass(vignette);   // before OutputPass if it should work in linear; after for a display-space effect
```

### Your own full-screen pass

```js
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uWarm: { value: 0.06 } },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uWarm; varying vec2 vUv;
    void main() { vec4 c = texture2D(tDiffuse, vUv); c.rgb += vec3(uWarm, uWarm * 0.4, -uWarm * 0.6); gl_FragColor = c; }`,
});
```

`tDiffuse` is filled with the previous pass's output automatically.

## Recipes

### Bloom that doesn't white everything out

- Start at strength 0.3 to 0.5, radius 0.4 to 0.6, threshold 0.8 to 0.9 (with tone mapping; much lower thresholds if `NoToneMapping`).
- Make only the things that should glow bright: emissive with `emissiveIntensity` 2 to 6, or `MeshBasicMaterial` colours multiplied above 1 with `toneMapped = false`.
- **Selective bloom** (only some objects glow): render the scene twice with layers, darkening non-glowing objects in the bloom render, then combine with a `ShaderPass` (the three.js "selective bloom" example pattern). Simpler alternative: keep everything else below the threshold.

### Product beauty pass

`RenderPass` → `GTAOPass` (subtle, `blendIntensity` 0.6) → `UnrealBloomPass` (0.15) → `OutputPass` → `SMAAPass`. Use on a still or slow turntable; skip GTAO on phones.

### Miniature / tilt-shift

Horizontal and vertical tilt-shift shaders after the render: makes a full-size house site look like an architect's model. Pair with a high camera, saturated colours and an orthographic or long lens.

### Film still

`RenderPass` → `BokehPass` (focus on the subject) → `OutputPass` → `ShaderPass(VignetteShader)` → `FilmPass(0.15)`. Use `ACESFilmicToneMapping` for this one.

### Outline on hover

`OutlinePass` with `selectedObjects = [hovered]`; `visibleEdgeColor` from the palette accent. Clear when nothing is hovered.

## Phones and reduced motion

- Check frame time; drop AO and DOF first, then bloom resolution (`bloomPass.resolution` smaller), then the whole composer.
- `FilmPass`, `GlitchPass` and `AfterimagePass` animate: off under reduced motion (the kit renders one frame, so these show one frozen frame; make sure that frame still looks good).
- `composer.setPixelRatio(Math.min(devicePixelRatio, 1.5))` on phones keeps effects affordable.

## WebGPU equivalent

With `WebGPURenderer`, post-processing is node-based: `RenderPipeline` (renamed from `PostProcessing` in r183; the old name warns) with nodes from `three/addons/tsl/display/` (`BloomNode`, `DepthOfFieldNode`, `GTAONode`, `SSRNode`, `SSGINode`, `TRAANode`, `FXAANode`, `SMAANode`, `OutlineNode`, `GodraysNode`, `LensflareNode`, `ChromaticAberrationNode`, `FilmNode`, `MotionBlur`, `PixelationPassNode`, `RetroPassNode`, `CRT`, `Sepia`, `Lut3DNode`, `FSR1Node`, `DenoiseNode`, `SSSNode`, `TransitionNode` and more). See `14-webgpu-and-tsl.md`. These don't work with `EffectComposer`.
