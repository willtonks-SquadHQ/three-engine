# Models and loaders

*three.js r187. Loader methods and glTF extensions checked in `vendor/three/examples/jsm/loaders/`.*

## glTF is the format

**glTF 2.0** ("the JPEG of 3D", Khronos) is the format to use: it holds meshes, PBR materials, textures, cameras, lights, animation, skins and morph targets, in metres, Y up. It comes in two forms:

- `.gltf`: JSON plus separate `.bin` and image files.
- `.glb`: one binary file with everything inside. **Our pages only take `.glb`** (one asset import). `tools/gltf_to_glb.py` joins a `.gltf` and its files into a `.glb` (standard library only).

Export from Blender with File → Export → glTF 2.0 (`.glb`), "Apply modifiers" on, "+Y up" on.

## Loading a model in this folder

```js
import modelUrl from 'asset:models/wooden-stool/wooden_stool_02_1k.glb';
import { loadGLB } from '../../../kit/kit.js';

export default async function build(ctx) {
  const gltf = await loadGLB(modelUrl);        // GLTFLoader.loadAsync on the data: URL
  const model = gltf.scene;
  model.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  return model;
}
```

`gltf` has: `scene` (the root), `scenes`, `animations` (`AnimationClip[]`), `cameras`, `asset` (generator, version), `parser`, `userData`.

The asset folder must have a `source.json` (licence, url, author); the packer writes the credit into the page.

## GLTFLoader (r187)

| Method | Use |
|---|---|
| `load(url, onLoad, onProgress, onError)`, `loadAsync(url)` | Fetch and parse |
| `parse(arrayBuffer or json, path, onLoad, onError)`, `parseAsync(data, path)` | Parse bytes you already have |
| `setDRACOLoader(dracoLoader)` | Geometry compressed with Draco |
| `setKTX2Loader(ktx2Loader)` | Textures compressed with KTX2 / Basis |
| `setMeshoptDecoder(MeshoptDecoder)` | Geometry compressed with meshoptimizer |
| `register(callback)`, `unregister` | Plug-ins for custom extensions |

Extensions r187 reads (grep of `GLTFLoader.js`): `KHR_materials_anisotropy`, `_clearcoat`, `_diffuse_roughness` (new), `_dispersion`, `_emissive_strength`, `_ior`, `_iridescence`, `_sheen`, `_specular`, `_transmission`, `_unlit`, `_volume`; `KHR_lights_punctual`; `KHR_mesh_quantization`; `KHR_texture_transform`; `KHR_texture_basisu`; `KHR_draco_mesh_compression`; `KHR_meshopt_compression` and `EXT_meshopt_compression`; `EXT_mesh_gpu_instancing`; `EXT_texture_webp`; `EXT_texture_avif`; `EXT_materials_bump`. Not supported: `KHR_materials_variants` (needs a plug-in), `KHR_animation_pointer` (partial plug-ins exist outside three.js).

### Compression and offline pages

| Compression | Decoder | Works in our packed pages? |
|---|---|---|
| None | | Yes |
| `KHR_mesh_quantization` | built in | Yes |
| Meshopt | `three/addons/libs/meshopt_decoder.module.js` (an ES module with the WebAssembly embedded as text, MIT) | **Yes**: `import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'; loader.setMeshoptDecoder(MeshoptDecoder);` |
| Draco | `libs/draco/` (`draco_decoder.js`, `.wasm`, wrapper), loaded by path in a Worker | **Not as is**: `DRACOLoader` fetches its decoder files from `setDecoderPath()`, which the packer cannot supply. Decompress before adding (`gltf-transform` or Blender re-export without Draco) |
| KTX2 / Basis textures | `libs/basis/` transcoder, loaded by path in a Worker | **Not as is**, for the same reason. Use JPEG/PNG/WebP textures at 1k |
| WebP / AVIF textures | browser | Yes |

So: for pages here, store models as plain `.glb` with JPEG or WebP textures, or meshopt-compressed. Keep each page under about 15 MiB.

### What to do after loading

```js
const box = new THREE.Box3().setFromObject(model);
const size = box.getSize(new THREE.Vector3());
const centre = box.getCenter(new THREE.Vector3());
model.position.sub(centre);              // centre it (the viewer does this for you)
model.position.y += size.y / 2;          // sit it on the floor

model.traverse((o) => {
  if (!o.isMesh) return;
  o.castShadow = true;
  o.receiveShadow = true;
  if (o.material.map) o.material.map.anisotropy = renderer.capabilities.getMaxAnisotropy();
});
```

- Find parts by name: `model.getObjectByName('Door_L')` (names come from the modelling program).
- Change a part's colour: clone its material first (`o.material = o.material.clone()`), or every mesh sharing it changes.
- Models are often far too big or small (centimetres exported as metres). Scale to a known real size: a door is 2.04 m tall in Australia (2040 mm standard), a stool seat about 0.45 m, a person 1.7 m.
- Lights inside a glTF (`KHR_lights_punctual`) use physical units already.

### Animation in a glTF

```js
const mixer = new THREE.AnimationMixer(gltf.scene);
const action = mixer.clipAction(gltf.animations[0]);
action.play();
return { object: gltf.scene, frame: (dt) => mixer.update(dt) };
```

See `09-animation.md` for cross-fades, loops and morph targets.

### Cloning skinned models

`model.clone()` breaks skinned meshes (characters). Use `SkeletonUtils.clone(model)` from `three/addons/utils/SkeletonUtils.js`.

## Other loaders in r187

All in `three/addons/loaders/`. Prefer converting to glTF; these exist for when you can't.

| Loader | Format | Notes |
|---|---|---|
| `OBJLoader` (+ `MTLLoader`) | Wavefront OBJ | Very common for free models; no PBR, no animation |
| `FBXLoader` | Autodesk FBX | Animations from Mixamo-style sources; heavy; convert where possible |
| `STLLoader` | STL | 3D printing; geometry only, no UVs; give it a material |
| `PLYLoader` | PLY | Scans and point clouds; may have vertex colours |
| `ColladaLoader` | DAE | Old SketchUp exports |
| `3MFLoader` | 3MF | 3D printing |
| `3DMLoader` | Rhino .3dm | Needs the rhino3dm library (not bundled; loads by path) |
| `USDLoader` (and `USDZLoader`, deprecated name) | USD / USDZ | Apple AR files; r179 renamed to `USDLoader` |
| `IFC` | Building models | **Not in three.js.** IFC (BIM) needs a separate library (web-ifc, MPL-2.0). Note for builder work: export IFC to glTF in a BIM tool instead |
| `SVGLoader` | SVG | Paths to `Shape`s for extruding logos and plans: `SVGLoader.createShapes(path)` is deprecated since r185: use `path.toShapes(true)` |
| `FontLoader`, `TTFLoader` | Typeface JSON / TTF | For `TextGeometry` (`15-text-lines-points.md`). TTF needs the opentype library (not bundled) |
| `HDRLoader` | Radiance `.hdr` | Replaced `RGBELoader` in r180 (old name still works, deprecated) |
| `EXRLoader` | OpenEXR | HDR images; larger |
| `UltraHDRLoader` | JPEG with gain map | Small HDR files (Poly Haven offers these) |
| `HDRCubeTextureLoader` | Six HDR images | Older sky format |
| `KTX2Loader`, `KTXLoader`, `DDSLoader`, `PVRLoader`, `TGALoader`, `TIFFLoader`, `JXLLoader` | Compressed or uncommon textures | See the table above for offline limits |
| `LUTCubeLoader`, `LUT3dlLoader`, `LUTImageLoader` | Colour grading LUTs | With `LUTPass` |
| `IESLoader` | IES light profiles | Real light-fitting distributions (WebGPU `IESSpotLight`) |
| `VOXLoader` | MagicaVoxel | r187 changed the result to `result.chunks`; `VOXMesh` replaced by `buildMesh()` |
| `LDrawLoader` | LDraw (brick-model) parts | |
| `GCodeLoader` | 3D printer toolpaths | |
| `PCDLoader`, `XYZLoader` | Point clouds | Laser scans of sites |
| `GaussianSplatPLYLoader`, `SPLATLoader`, `KSPLATLoader`, `SPZLoader`, `GLTFGaussianSplatLoaderExtension` | **Gaussian splats** (new) | Photoreal captures of real places; draw with `objects/GaussianSplat.js` |
| `BVHLoader` | Motion capture | |
| `MD2Loader`, `MDDLoader` | Old game formats | |
| `NRRDLoader` | Medical volumes | |
| `PDBLoader` | Molecules | |
| `TDSLoader` | 3DS | Old |
| `VRMLLoader` | VRML | Old |
| `AMFLoader`, `KMZLoader` | Additive manufacturing; Google Earth | |
| `MaterialXLoader` | MaterialX | WebGPU node materials |
| `VTKLoader`, `LWOLoader` | VTK, LightWave | **Deprecated: removed in r194 and r195** |

## Exporters

`three/addons/exporters/`: `GLTFExporter` (save a scene as glTF/GLB, e.g. a configurator's result), `OBJExporter`, `STLExporter` (3D print), `PLYExporter`, `USDZExporter` (Apple AR Quick Look), `DRACOExporter`, `EXRExporter`, `KTX2Exporter`.

```js
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
const glb = await new GLTFExporter().parseAsync(scene, { binary: true });
const url = URL.createObjectURL(new Blob([glb], { type: 'model/gltf-binary' }));
```

A download link like this is fine in standalone pages; Squad Pages can't trigger downloads (unconfirmed, see the HTML-Portfolio open questions).

## Finding free models (licence first)

Only CC0, public domain, MIT, Apache 2.0 or CC BY 4.0 (with credit). Where we look (`23-licences-and-sources.md` has the detail):

| Source | Licence | Notes |
|---|---|---|
| Poly Haven (polyhaven.com) | CC0 | Models, textures, HDRIs; has a public API (`tools/fetch_polyhaven.py`) |
| Khronos glTF Sample Assets (github.com/KhronosGroup/glTF-Sample-Assets) | Per model: many CC0 or CC BY 4.0, some others | Check each model's `LICENSE.md`; skip anything with trademarks or NC |
| three.js repository models (examples/models) | Mixed; each folder has its own licence | Not in the npm package; check each |
| Kenney (kenney.nl) | CC0 | Low-poly kits: city, furniture, nature. Check robots.txt and terms before bulk download |
| Quaternius (quaternius.com) | CC0 | Low-poly packs |
| Smithsonian Open Access (3d.si.edu) | CC0 for items marked CC0 | Scans of real objects |

Never: Sketchfab models without a clearly stated CC0/CC BY licence, "free for personal use" models, ripped game assets, anything NC or ND.

## Model hygiene checklist

- Real size in metres; origin at the base centre.
- Under about 100k triangles for a library page (check `renderer.info.render.triangles`).
- Textures 1k (2k only for a hero), JPEG or WebP for colour, PNG only where alpha is needed.
- One `.glb`, no external files.
- `source.json` with title, author, licence, url, how it was fetched, date.
- Thumbnail checked by eye (`tools/thumbs.py` waits for textures to decode before the screenshot).
