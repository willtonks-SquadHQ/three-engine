# How three.js works

*Checked against three.js r187 (`vendor/three/src/constants.js`: `REVISION = '187'`).*

three.js is a library that turns a description of a 3D world (objects, lights, a camera) into pictures, sixty times a second, using the browser's graphics API (WebGL 2, or WebGPU with the separate build). You describe *what* is there; three.js works out *how* to draw it.

## The four things every scene needs

| Thing | Class | Job |
|---|---|---|
| Renderer | `THREE.WebGLRenderer` | Owns the `<canvas>` and the graphics context; draws a scene from a camera's point of view |
| Scene | `THREE.Scene` | The root of the world. Everything you want drawn is added to it, directly or through children |
| Camera | `THREE.PerspectiveCamera` (usually) | Where we look from and how wide the lens is |
| Something to see | `THREE.Mesh` = geometry + material | The shape (`BufferGeometry`) and how its surface responds to light (`Material`) |

Plus, for any lit material, **light**: a `DirectionalLight`, a `HemisphereLight`, or an environment map on `scene.environment`. A `MeshStandardMaterial` with no light is black.

```js
import * as THREE from 'three';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#15171c');

const camera = new THREE.PerspectiveCamera(35, canvas.clientWidth / canvas.clientHeight, 0.1, 100);
camera.position.set(3, 2, 5);
camera.lookAt(0, 0, 0);

const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#ff7a3d' }));
scene.add(box);
scene.add(new THREE.HemisphereLight('#ffffff', '#444444', 1.5));

renderer.setAnimationLoop(() => {
  box.rotation.y += 0.01;
  renderer.render(scene, camera);
});
```

In this folder you rarely write that by hand: `kit/kit.js` (`mount`) and `kit/viewer.js` (`Viewer`) do the set-up, sizing, loop and clean-up correctly. See `00-index.md` for the walkthrough.

## The renderer

`new THREE.WebGLRenderer(options)`. The options r187 reads (defaults from `src/renderers/WebGLRenderer.js`):

| Option | Default | Notes |
|---|---|---|
| `canvas` | a new canvas | Pass your own `<canvas>` |
| `antialias` | `false` | Turn on for crisp edges; costs a little. Post-processing ignores it (use `FXAAPass` or `SMAAPass` there) |
| `alpha` | `false` | `true` makes the canvas see-through where nothing is drawn (the kit's `mount` uses this) |
| `premultipliedAlpha` | `true` | Leave alone |
| `preserveDrawingBuffer` | `false` | `true` only to read pixels back or screenshot (the viewer turns it on in `#thumb` mode) |
| `powerPreference` | `'default'` | `'high-performance'` asks for the discrete GPU on laptops |
| `depth` / `stencil` | `true` / `false` | Depth buffer on, stencil off |
| `failIfMajorPerformanceCaveat` | `false` | `true` refuses software rendering |
| `reversedDepthBuffer` | `false` | New: better depth precision over huge distances where supported (wins over the next option if both are set) |
| `logarithmicDepthBuffer` | `false` | Older fix for huge scale ranges; slower, and ignored when `reversedDepthBuffer` is on |
| `outputBufferType` | `UnsignedByteType` | New: render into a half-float buffer (`HalfFloatType`) for HDR-style output chains |

Important properties after creation:

- `renderer.setPixelRatio(n)`: device pixels per CSS pixel. Cap at 2.
- `renderer.setSize(w, h, false)`: drawing-buffer size. The `false` stops three.js writing `style.width/height` onto the canvas.
- `renderer.toneMapping` (default `NoToneMapping`) and `renderer.toneMappingExposure` (default `1`). See `06-textures-and-colour.md`.
- `renderer.outputColorSpace` (default `SRGBColorSpace`). Leave it.
- `renderer.shadowMap.enabled` and `.type` (`PCFShadowMap` by default). See `05-light-and-shadow.md`.
- `renderer.info`: draw calls, triangles, textures in memory. See `11-performance.md`.
- `renderer.setAnimationLoop(fn)`: the frame loop; `null` stops it.
- `renderer.dispose()`: frees the context. Removing the canvas does not.

## The scene graph

Everything you can place is an `Object3D`: meshes, lights, cameras, groups, the scene itself. Each has a parent and children. Moving a parent moves its children.

```js
const car = new THREE.Group();
const body = new THREE.Mesh(bodyGeometry, paint);
const wheel = new THREE.Mesh(wheelGeometry, rubber);
wheel.position.set(0.8, -0.3, 0.6);   // relative to the car
car.add(body, wheel);
scene.add(car);
car.position.x = 5;                   // body and wheel come along
```

Useful methods on every `Object3D`:

| Method | What it does |
|---|---|
| `add(...objects)`, `remove(...)`, `removeFromParent()`, `clear()` | Change children |
| `attach(object)` | Re-parent while keeping the object's world position |
| `traverse(fn)` | Visit this object and every descendant (use it to set shadows, materials, dispose) |
| `getObjectByName(name)` | Find a child by `name` (models from Blender keep their names) |
| `lookAt(x, y, z)` | Point the object's −Z axis (cameras) or +Z (other objects) at a point |
| `getWorldPosition(v)`, `getWorldQuaternion(q)`, `getWorldDirection(v)` | Where it really is, after all parents |
| `localToWorld(v)`, `worldToLocal(v)` | Convert points between spaces |
| `updateMatrixWorld(force)` | Recompute world matrices now (the renderer does it every frame anyway) |

Other useful fields: `visible`, `name`, `userData` (your own data), `renderOrder`, `frustumCulled`, `castShadow`, `receiveShadow`, `layers`.

## Transforms

Each object has three transform parts, applied in this order: **scale, then rotation, then position**, relative to its parent.

- `position`: a `Vector3`. `obj.position.set(x, y, z)`.
- `rotation`: an `Euler` in **radians** (`THREE.MathUtils.degToRad(45)`), order `'XYZ'` by default. Change `rotation.order` if a turn looks wrong (for a camera-like yaw then pitch, `'YXZ'`).
- `quaternion`: the same rotation as a quaternion; kept in sync with `rotation` automatically. Use it for smooth blending (`quaternion.slerp(target, t)`) and to avoid gimbal lock.
- `scale`: a `Vector3`. Negative scale flips the object inside out (normals and culling get confused).

Each object keeps a local `matrix` and a `matrixWorld`. With `matrixAutoUpdate = true` (the default) three.js rebuilds them from position, rotation and scale every frame. For thousands of objects that never move, set `matrixAutoUpdate = false` and call `updateMatrix()` once yourself.

## Coordinate system and units

- **Right-handed, Y up.** +X is right, +Y is up, +Z comes towards the viewer. A camera looks down its own −Z.
- **Units are whatever you decide**, but lights, physics and loaders assume **1 unit = 1 metre**. glTF models are in metres. Keep builder parts in metres (`18-builder-3d.md`).
- Angles are radians everywhere. `Math.PI` = 180°.
- `THREE.MathUtils` has `degToRad`, `radToDeg`, `clamp`, `lerp`, `damp`, `smoothstep`, `smootherstep`, `mapLinear`, `randFloat`, `randFloatSpread`, `seededRandom`, `euclideanModulo`, `pingpong`.

## How a frame is drawn

1. `renderer.render(scene, camera)` updates every world matrix and the camera's matrices.
2. It **culls**: objects whose bounding sphere is outside the camera's view (frustum) are skipped (`frustumCulled = true` by default).
3. It sorts what is left into lists: opaque (front to back), transmissive (glass), transparent (back to front).
4. For each object it picks or compiles a **shader program** for its material and the scene's lights (compiling is the slow first-frame hitch; `renderer.compile(scene, camera)` or `compileAsync` does it ahead of time).
5. It sets uniforms and issues one **draw call** per mesh (per material group). Draw calls are the main cost; see `11-performance.md`.
6. Tone mapping and the sRGB conversion are applied in the material shaders at the end (or by `OutputPass` when post-processing).

## The render loop

Use `renderer.setAnimationLoop(fn)`, not `requestAnimationFrame`: it works with WebXR and pauses cleanly with `setAnimationLoop(null)`.

Time: use `THREE.Timer` (r183 deprecated `THREE.Clock`, which now warns).

```js
const timer = new THREE.Timer();
timer.connect(document);          // pauses time while the tab is hidden: no jump on return
renderer.setAnimationLoop((stamp) => {
  timer.update(stamp);
  const dt = Math.min(timer.getDelta(), 0.1);   // seconds since the last frame, capped
  const t = timer.getElapsed();                 // seconds since start
  mesh.rotation.y += dt * 0.5;                  // speed in radians per second, frame-rate independent
  renderer.render(scene, camera);
});
```

`Timer` methods in r187: `connect(document)`, `disconnect()`, `update(timestamp)`, `getDelta()`, `getElapsed()`, `getTimescale()`, `setTimescale(n)`, `reset()`, `dispose()`.

**Always multiply motion by `dt`.** A 120 Hz phone otherwise spins things twice as fast as a 60 Hz laptop.

## When not to keep drawing

A three.js page that draws every frame forever drains phone batteries. The kit stops the loop when:

- the canvas is off screen (`IntersectionObserver`),
- the tab is hidden (`visibilitychange`),
- the visitor asked for reduced motion (one still frame only).

For a scene that only changes when the visitor drags (a model viewer with no auto-rotate), render on demand: call `renderer.render` from the controls' `change` event instead of a loop.

## Building blocks at a glance

| Folder in `vendor/three/src/` | What lives there |
|---|---|
| `core/` | `Object3D`, `BufferGeometry`, `BufferAttribute`, `Raycaster`, `Layers`, `Timer`, `EventDispatcher` |
| `math/` | `Vector2/3/4`, `Matrix3/4`, `Quaternion`, `Euler`, `Color`, `Box3`, `Sphere`, `Plane`, `Ray`, `Frustum`, `Spherical`, `MathUtils` |
| `geometries/` | The 21 built-in shapes (`03-geometry.md`) |
| `materials/` | 18 material classes (`04-materials.md`) |
| `lights/` | Ambient, Directional, Hemisphere, Point, Spot, RectArea, LightProbe |
| `cameras/` | Perspective, Orthographic, Array, Cube, Stereo |
| `objects/` | `Mesh`, `InstancedMesh`, `BatchedMesh`, `SkinnedMesh`, `Line`, `LineSegments`, `LineLoop`, `Points`, `Sprite`, `LOD`, `Group`, `Bone`, `Skeleton` |
| `textures/` | `Texture`, `CanvasTexture`, `DataTexture`, `CubeTexture`, `VideoTexture`, `CompressedTexture`, `DepthTexture`, `Data3DTexture` |
| `loaders/` | `TextureLoader`, `FileLoader`, `ImageBitmapLoader`, `CubeTextureLoader`, `ObjectLoader`, `LoadingManager` |
| `animation/` | `AnimationMixer`, `AnimationClip`, `KeyframeTrack` types |
| `extras/` | `Shape`, `Path`, curves, `PMREMGenerator`, `ShapeUtils`, `ImageUtils` |
| `helpers/` | `AxesHelper`, `GridHelper`, `BoxHelper`, `Box3Helper`, light and camera helpers, `ArrowHelper`, `PolarGridHelper`, `SkeletonHelper`, `PlaneHelper` |
| `renderers/` | `WebGLRenderer` (and the shared code for `WebGPURenderer`) |
| `nodes/` | The node system behind TSL and `WebGPURenderer` (`14-webgpu-and-tsl.md`) |

Everything else (controls, loaders for models, post-processing, extra geometries) is an **add-on** in `vendor/three/examples/jsm/`, imported as `'three/addons/<folder>/<File>.js'`. `19-addons-catalogue.md` lists them all.

## Helpers worth knowing while building

```js
scene.add(new THREE.AxesHelper(1));                       // red X, green Y, blue Z
scene.add(new THREE.GridHelper(10, 10));                  // a floor grid
scene.add(new THREE.BoxHelper(mesh));                     // bounding box outline
scene.add(new THREE.DirectionalLightHelper(light));
scene.add(new THREE.CameraHelper(light.shadow.camera));   // see the shadow box
```

Take them out before shipping.
