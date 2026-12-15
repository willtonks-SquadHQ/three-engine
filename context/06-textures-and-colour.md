# Textures and colour

*three.js r187. Texture defaults from `vendor/three/src/textures/Texture.js`.*

## Colour management in one page

Screens show **sRGB** values. Lighting maths only works in **linear** values. three.js keeps everything linear inside and converts to sRGB at the very end (`renderer.outputColorSpace = SRGBColorSpace`, the default). Your job is to tell it which inputs are colours.

| Input | Colour space | Why |
|---|---|---|
| `color: '#ff7a3d'`, `Color.set('#…')`, `setStyle('rgb(…)')`, `setHex` | Converted from sRGB for you | CSS colours are sRGB |
| `Color.setRGB(r, g, b)` | **Linear** unless you pass `THREE.SRGBColorSpace` as the 4th argument | Common source of washed-out colours |
| `map`, `emissiveMap`, `specularColorMap`, `sheenColorMap` (colour pictures) | Set `texture.colorSpace = THREE.SRGBColorSpace` | A photo is sRGB |
| `normalMap`, `roughnessMap`, `metalnessMap`, `aoMap`, `displacementMap`, `alphaMap`, `bumpMap` | Leave `NoColorSpace` (the default) | Data, not colour |
| HDR environment (`.hdr`, `.exr`) | Linear (the loader sets it) | |
| `GLTFLoader` | Sets colour spaces correctly for you | |
| `CanvasTexture` of drawn colours | `SRGBColorSpace` | You drew in CSS colours |
| Vertex colours | Linear: convert with `color.convertSRGBToLinear()` if you picked them in CSS | |

`THREE.ColorManagement.enabled` is `true` by default: leave it.

## Tone mapping

The scene is lit in high dynamic range (highlights brighter than 1). Tone mapping squeezes that into what a screen can show. Set `renderer.toneMapping` (default `NoToneMapping`) and `renderer.toneMappingExposure` (default 1).

| Constant | Look | Use when |
|---|---|---|
| `NoToneMapping` | Highlights clip hard to white | Flat UI-like scenes, exact colours with `MeshBasicMaterial` |
| `LinearToneMapping` | Exposure only, still clips | Rarely |
| `ReinhardToneMapping` | Soft, a bit grey | Old tutorials |
| `CineonToneMapping` | Filmic, contrasty | Stylised |
| `ACESFilmicToneMapping` | Film look; rich, desaturates and hue-shifts bright colours | Moody, cinematic scenes |
| `AgXToneMapping` | Gentle film look; keeps very bright colours from going flat; slightly muted | Scenes with bright saturated lights (neon, sunsets) |
| `NeutralToneMapping` | **Keeps base colours close to what you picked**, compresses only highlights | **Brand colours, products, e-commerce, our default** |
| `CustomToneMapping` | Your own GLSL | |

Brand colours drift under ACES (orange goes yellow, blue goes purple). `kit/viewer.js` uses Neutral. With `EffectComposer`, tone mapping happens in `OutputPass` (always the last pass).

`material.toneMapped = false` exempts one material (a logo plane, a UI marker).

## Colour in this folder

Pages pass colours as CSS variables; the viewer reads them with `cssColour('--accent')` into `ctx.palette`: `stage`, `ink`, `accent`, `accent2`, `paper`, `metal`, `glass`. Shapes should use the palette, not hard-coded hex, so the gallery can re-skin everything. Builder parts may use real material colours (timber, concrete) since those are the subject.

## Texture basics

`new THREE.Texture(image, mapping, wrapS, wrapT, magFilter, minFilter, format, type, anisotropy, colorSpace)`. Defaults: `ClampToEdgeWrapping`, `LinearFilter` (mag), `LinearMipmapLinearFilter` (min), `RGBAFormat`, `UnsignedByteType`, anisotropy 1, `NoColorSpace`, `flipY = true`, `generateMipmaps = true`.

| Property | Use |
|---|---|
| `wrapS`, `wrapT` | `RepeatWrapping` for tiling (bricks, boards); `MirroredRepeatWrapping` hides seams |
| `repeat` | How many times across the UV range |
| `offset`, `rotation`, `center` | Slide or turn the texture (rotation is around `center`) |
| `anisotropy` | Sharpness at glancing angles: `renderer.capabilities.getMaxAnisotropy()` (usually 16) for floors and roads |
| `magFilter` / `minFilter` | `NearestFilter` for pixel art and data lookups |
| `colorSpace` | See the table above |
| `flipY` | `false` for glTF textures (the loader handles it) and `ImageBitmap` |
| `needsUpdate` | Set to `true` after changing the image or a `CanvasTexture`'s drawing |
| `channel` | Which UV set to use (0 = `uv`, 1 = `uv1`…) |

Changes to `wrapS`, filters or `colorSpace` after first use need `texture.needsUpdate = true`.

## Real-world scale

For tiling materials sized in metres:

```js
const tileWidth = 0.23, tileHeight = 0.076;   // a brick plus mortar, in metres (230 × 76 mm module)
wall.material.map.repeat.set(wallLength / tileWidth, wallHeight / tileHeight);
```

But one texture object has one `repeat`. For walls of different sizes either clone the texture per mesh (`tex.clone()`, shares the image), or make UVs in metres when you build the geometry and leave `repeat` at `1 / tileSize`. Poly Haven textures state their real-world size on the asset page (often 1 m or 2 m square); record it in `source.json`'s `via` or meta notes.

## Loading textures in this folder

There is no network at run time: textures go in through the packer's `asset:` imports, which give a `data:` URL.

```js
import { loadColourTexture, loadDataTexture } from '../../../kit/kit.js';
import diffuseUrl from 'asset:textures/red-brick/red_brick_diff_1k.jpg';
import normalUrl from 'asset:textures/red-brick/red_brick_nor_gl_1k.jpg';
import roughUrl from 'asset:textures/red-brick/red_brick_rough_1k.jpg';

const map = await loadColourTexture(diffuseUrl, ctx.renderer, 4);  // sRGB, repeat-wrapped, max anisotropy, repeat 4
const normalMap = await loadDataTexture(normalUrl, 4);             // linear, repeat 4
const roughnessMap = await loadDataTexture(roughUrl, 4);
const material = new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap });
```

**Normal maps come in two conventions.** OpenGL (`_nor_gl`, +Y up) is what three.js expects. DirectX (`_nor_dx`) needs `material.normalScale.y = -1`. Poly Haven offers both; fetch `nor_gl`.

## Textures without files

Often better than a download: tiny, re-colourable, sharp at any size.

### CanvasTexture

```js
const c = document.createElement('canvas');
c.width = c.height = 512;
const g = c.getContext('2d');
g.fillStyle = '#d8d2c4'; g.fillRect(0, 0, 512, 512);
g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 6;
for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke(); }
const tiles = new THREE.CanvasTexture(c);
tiles.colorSpace = THREE.SRGBColorSpace;
tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping;
```

Good for: grids, tiles, labels and signs, stripes, gradients, noise (draw random pixels), floor-plan drawings, a matcap.

### DataTexture

```js
const size = 256, data = new Uint8Array(size * size * 4);
for (let i = 0; i < size * size; i++) { const v = Math.random() * 255; data.set([v, v, v, 255], i * 4); }
const noise = new THREE.DataTexture(data, size, size);   // RGBAFormat, UnsignedByteType by default
noise.needsUpdate = true;
```

Use for lookup tables, noise, height fields, and passing data to shaders.

### Procedural in a shader

Wood grain, marble, concrete speckle, brick bonds, rust and checkers can all be computed per pixel from position (`13-shaders.md`, `16-procedural.md`). No seams, no download, infinite resolution. The `examples/jsm/textures/FlakesTexture.js` add-on draws metallic-flake normal maps on a canvas (car paint).

## Video, render targets and others

- `VideoTexture(video)`: a playing `<video>` as a texture. Set `colorSpace` to sRGB. Mute and `playsinline` for autoplay on phones.
- `WebGLRenderTarget(w, h, options)`: render a scene into a texture (`target.texture`) for screens inside screens, mirrors, minimaps, post-processing.
- `CubeTexture` / `CubeTextureLoader`: six images; older sky format. Prefer an equirectangular HDR.
- `CompressedTexture`: KTX2 / Basis (`07-models-and-loaders.md`): much less GPU memory for big texture sets.
- `Data3DTexture`, `DataArrayTexture`: volumes and texture arrays for advanced shaders.
- `DepthTexture`: read the depth buffer in a shader (soft particles, fog, outlines).

## Memory

A texture costs width × height × 4 bytes on the GPU, plus a third for mipmaps, no matter how small the JPEG was. A 4k texture is 85 MB of GPU memory; 1k is 5 MB. Keep to **1k** for library pages (the AUTHORING rule), 2k only for a hero close-up. Power-of-two sizes (512, 1024, 2048) mipmap best. `texture.dispose()` when finished.

## Colour choice for 3D (art direction)

- Keep albedo out of the extremes: darkest around `#1a1a1a`, lightest around `#f0f0f0`. Lighting needs room.
- Pick a small palette (2 to 3 hues plus neutrals) and let light and shadow make the variations.
- Saturated colours look more saturated under bloom and less under ACES.
- Warm key light plus cool fill (or the reverse) gives depth for free.
- Dark backgrounds make emissive accents sing; light backgrounds suit architectural and product work.
- Check contrast of any text over a canvas; three.js colour does not count towards WCAG, but your HTML text over it does (`21-accessibility-and-devices.md`).
