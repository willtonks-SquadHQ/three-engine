# Shaders

*three.js r187, WebGL 2 (GLSL ES 3.0; three.js writes `#version 300 es` and maps `gl_FragColor`/`texture2D` for you in `ShaderMaterial`).*

A shader is a small program the GPU runs for every vertex (vertex shader) and every pixel (fragment shader), all at once. They are how you get water, grass, holograms, dissolves, procedural wood and a million moving particles at 60 fps.

## ShaderMaterial skeleton

```js
const material = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 },
    uColour: { value: new THREE.Color('#ff7a3d') },
    uMap: { value: someTexture },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    varying vec3 vNormal;
    void main() {
      vUv = uv;
      vNormal = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform float uTime;
    uniform vec3 uColour;
    varying vec2 vUv;
    varying vec3 vNormal;
    void main() {
      float light = 0.4 + 0.6 * max(dot(vNormal, normalize(vec3(0.4, 0.8, 0.5))), 0.0);
      gl_FragColor = vec4(uColour * light, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
// every frame: material.uniforms.uTime.value = t;
```

**Provided automatically by `ShaderMaterial`** (not `RawShaderMaterial`): attributes `position`, `normal`, `uv` (and `color` with `vertexColors`); uniforms `modelMatrix`, `modelViewMatrix`, `projectionMatrix`, `viewMatrix`, `normalMatrix`, `cameraPosition`, `isOrthographic`.

**End the fragment shader with `#include <colorspace_fragment>`** (and `tonemapping_fragment` before it if the scene uses tone mapping), or colours come out too dark: three.js expects linear output from a shader and converts at the end only in these chunks.

Options: `transparent`, `side`, `depthWrite`, `blending`, `lights: true` (pulls in light uniforms; then you must use the lighting chunks), `fog: true` (with the fog chunks), `defines: { USE_X: '' }`, `wireframe`, `glslVersion: THREE.GLSL3` (write `out vec4 fragColor` yourself).

Uniform types by JS value: number → `float`, `Vector2/3/4` → `vec2/3/4`, `Color` → `vec3`, `Matrix3/4` → `mat3/4`, `Texture` → `sampler2D`, arrays → arrays.

## Patching built-in materials: onBeforeCompile

Usually better than writing a whole shader: you keep three.js's lighting, shadows and fog and change one thing.

```js
const material = new THREE.MeshStandardMaterial({ color: palette.accent, roughness: 0.6 });
material.onBeforeCompile = (shader) => {
  shader.uniforms.uTime = uniforms.uTime;                      // share a uniform object you update
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nuniform float uTime;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      float sway = sin(uTime * 1.6 + position.x * 2.0) * 0.05 * position.y;   // grass or flag sway
      transformed.x += sway;`);
};
material.customProgramCacheKey = () => 'sway';
```

Useful chunk names to hook (in `vendor/three/src/renderers/shaders/ShaderChunk/`, 109 chunks): vertex `begin_vertex` (gives `transformed`), `beginnormal_vertex` (`objectNormal`), `project_vertex`, `worldpos_vertex`; fragment `color_fragment` (`diffuseColor`), `roughnessmap_fragment` (`roughnessFactor`), `metalnessmap_fragment`, `emissivemap_fragment` (`totalEmissiveRadiance`), `normal_fragment_maps`, `opaque_fragment` (final colour as `outgoingLight`), `dithering_fragment` (last). Read the chunk source before patching: the variable names are what you have to work with.

Patterns this unlocks: dissolve with noise and an edge glow (discard where noise < progress), wind sway, triplanar mapping, world-space grid overlays on a model, height-based tinting (snow on top), section-cut glow on a clipping plane, curved-world bend.

## GLSL toolbox

### Hash and value noise

```glsl
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.0; a *= 0.5; } return v; }
```

These are standard textbook functions; write them fresh rather than pasting from a site with an unknown licence. `three/addons/math/SimplexNoise.js` and `ImprovedNoise.js` (MIT) give noise on the CPU side for generating geometry.

### Shaping functions

| Function | Use |
|---|---|
| `step(edge, x)` | Hard cut: 0 below, 1 above |
| `smoothstep(a, b, x)` | Soft cut: antialiased edges |
| `fract(x)` | Repeat: stripes, grids, tiles |
| `mod(x, n)` | Repeat with period n |
| `mix(a, b, t)` | Blend colours or values |
| `clamp`, `abs`, `sign`, `min`, `max` | |
| `length(p)`, `distance` | Circles, rings, radial gradients |
| `atan(y, x)` | Angle round a point: pies, spirals |
| `fwidth(x)` | How much `x` changes per pixel: antialias procedural lines with `smoothstep(0.0, fwidth(x), x)` |

### Antialiased grid (a builder's favourite)

```glsl
float gridLine(vec2 p, float spacing, float width) {
  vec2 g = abs(fract(p / spacing - 0.5) - 0.5) / fwidth(p / spacing);
  return 1.0 - min(min(g.x, g.y) / width, 1.0);
}
// world-space grid on the ground: pass vWorld = (modelMatrix * vec4(position, 1.0)).xyz from the vertex shader
float major = gridLine(vWorld.xz, 1.0, 1.2);    // 1 m lines
float minor = gridLine(vWorld.xz, 0.1, 0.8);    // 100 mm lines
```

### Procedural materials (sketches)

- **Wood grain:** rings = `fract(length(p.xz * vec2(1.0, 0.2)) * 12.0 + fbm(p.xy * 3.0) * 0.6)`; mix light and dark timber by `smoothstep(0.3, 0.7, rings)`.
- **Brick (stretcher bond):** `vec2 b = p / vec2(0.23, 0.086); b.x += step(1.0, mod(b.y, 2.0)) * 0.5; vec2 f = fract(b); float mortar = step(f.x, 0.04) + step(f.y, 0.1);` (230 × 76 brick, 10 mm joints).
- **Concrete:** base grey, `fbm` at two scales into colour and roughness, tiny dark speckles from `step(0.97, hash(p * 400.0))`.
- **Corrugated iron:** displace by `sin(x * 2π / 0.0762)` (76 mm pitch) in the vertex shader, or fake with the normal.
- **Fresnel rim:** `float rim = pow(1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0), 3.0);` for holograms, x-ray, soft edges.

### Triplanar mapping (textures on any shape, no UVs)

```glsl
vec3 w = abs(normalize(vWorldNormal)); w /= (w.x + w.y + w.z);
vec4 c = texture2D(uMap, vWorld.yz * uScale) * w.x + texture2D(uMap, vWorld.xz * uScale) * w.y + texture2D(uMap, vWorld.xy * uScale) * w.z;
```

Perfect for terrain, rocks and generated building parts at real-world scale.

## Full-screen shaders

A backdrop shader on a plane covering the view (`PlaneGeometry(2, 2)`, vertex shader `gl_Position = vec4(position.xy, 0.0, 1.0);`, `frustumCulled = false`). Pass `uResolution` and `uTime`. Great for gradients, aurora, flowing noise, grids behind content. Keep loops short; on phones cap resolution.

## GPU particles

Move particles in the vertex shader from a start position and time, not on the CPU:

```glsl
attribute vec3 aSeed;     // random per point
uniform float uTime;
void main() {
  vec3 p = position;
  p.y += mod(uTime * (0.2 + aSeed.x * 0.3) + aSeed.y * 10.0, 10.0);   // rising, wrapping
  p.x += sin(uTime + aSeed.z * 6.28) * 0.2;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = (2.0 + aSeed.x * 3.0) * (300.0 / -mv.z);            // shrink with distance
  gl_Position = projectionMatrix * mv;
}
```

`gl_PointSize` is in device pixels: multiply by `renderer.getPixelRatio()` through a uniform. For round dots: `if (length(gl_PointCoord - 0.5) > 0.5) discard;`. Additive blending plus `depthWrite: false` for glows.

For particles that interact (flocking, fluid), use GPGPU: `three/addons/misc/GPUComputationRenderer.js` stores positions and velocities in float textures and updates them with fragment shaders each frame.

## Debugging shaders

- Compile errors print in the console with line numbers: three.js shows the full generated source around the error.
- Output values as colour: `gl_FragColor = vec4(vUv, 0.0, 1.0);` (UVs), `vec4(vNormal * 0.5 + 0.5, 1.0)` (normals).
- `renderer.debug.checkShaderErrors` is on by default; leave it on while developing.
- NaN shows as black; division by zero and `pow` of negatives are the usual causes.

## Precision and phones

- `precision highp float;` is the default in three.js where supported; some old phones only have mediump in fragment shaders: avoid huge world coordinates in fragment maths (subtract a local origin first).
- Avoid dynamic loops with variable bounds; constant bounds unroll.
- Texture reads are the expensive part; fewer is better.

## TSL instead of GLSL

With the WebGPU build, shaders are written in **TSL** (three.js shading language), JavaScript functions that compile to WGSL or GLSL. r187's `WebGLRenderer` can also run TSL node materials through `renderer.setNodesHandler(new WebGLNodesHandler())` (add-on `tsl/WebGLNodesHandler.js`, new and experimental). See `14-webgpu-and-tsl.md`. The `transpiler/` add-on (`GLSLDecoder`, `TSLEncoder`, `ShaderToyDecoder`) converts GLSL to TSL.
