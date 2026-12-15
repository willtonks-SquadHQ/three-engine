# Interaction

*three.js r187. Controls and Raycaster checked in `vendor/three/`.*

## Controls (camera)

All in `three/addons/controls/`. Each takes `(camera, domElement)`; pass the canvas (or its host) as `domElement`, never `document`, so the page still scrolls outside the scene.

| Control | Feel | Use for |
|---|---|---|
| `OrbitControls` | Turn round a target, zoom, pan | Model viewers, the library viewer, site overviews |
| `MapControls` | Pan with left drag, rotate with right; ground-plane feel | Site plans, maps, a top-down estate |
| `TrackballControls` | Free tumble, no fixed up | Molecules, abstract objects |
| `ArcballControls` | Tumble with a visible arcball gizmo, animations, saved states | CAD-like inspection |
| `FlyControls` | Free flight with keys and mouse | Fly-throughs |
| `FirstPersonControls` | Look by mouse position, move by keys | Simple walk-throughs (r184: `handleResize()` no longer needed) |
| `PointerLockControls` | FPS mouse look (pointer locked) | Walking through a house model (pair with `Octree` + `Capsule` for collisions) |
| `TransformControls` | Move, rotate, scale gizmo on an object | Editors, configurators, "place the shed on the block" |
| `DragControls` | Drag objects on a plane | Simple arrange-the-pieces UIs |

### OrbitControls settings (defaults from the source)

```js
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;          // default false; smooth glide (then call controls.update() every frame)
controls.dampingFactor = 0.05;          // default
controls.target.set(0, 1, 0);           // what it orbits
controls.minDistance = 2;               // default 0
controls.maxDistance = 30;              // default Infinity
controls.maxPolarAngle = Math.PI / 2 - 0.05;   // default π: stop at the horizon, never under the floor
controls.enablePan = false;             // default true; often confusing on phones
controls.autoRotate = !reducedMotion;   // default false; autoRotateSpeed 2.0 = 30 s per turn
controls.zoomToCursor = true;           // default false; zoom where the pointer is
controls.listenToKeyEvents(window);     // arrow keys pan (keyPanSpeed 7); call to enable keys
controls.addEventListener('change', render);   // for render-on-demand scenes
```

Other fields: `enableZoom`, `zoomSpeed`, `enableRotate`, `rotateSpeed`, `keyRotateSpeed`, `panSpeed`, `screenSpacePanning` (true), `minAzimuthAngle`/`maxAzimuthAngle`, `minZoom`/`maxZoom` (orthographic), `minTargetRadius`/`maxTargetRadius`, `mouseButtons`, `touches` (`ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN`), `keys`. Methods: `update(dt)`, `saveState()`, `reset()`, `getDistance()`, `getPolarAngle()`, `getAzimuthalAngle()`, `dispose()`.

### TransformControls

```js
const gizmo = new TransformControls(camera, renderer.domElement);
gizmo.attach(shed);
scene.add(gizmo.getHelper());          // add the helper to the scene, not the control itself
gizmo.setMode('translate');           // 'rotate', 'scale'
gizmo.translationSnap = 0.1;          // 100 mm steps
gizmo.rotationSnap = THREE.MathUtils.degToRad(15);
gizmo.showY = false;                  // keep it on the ground
gizmo.addEventListener('dragging-changed', (e) => { orbit.enabled = !e.value; });
```

Properties: `mode` ('translate'), `space` ('world' or 'local'), `size` (1), `translationSnap`, `rotationSnap`, `scaleSnap`, `showX/Y/Z`, `showXY/YZ/XZ`, `minX…maxZ` limits, `enabled`, `dragging`.

## Picking with Raycaster

```js
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
canvas.addEventListener('pointerdown', (e) => {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(pickable, true)[0];
  if (hit) select(hit.object, hit.point, hit.face?.normal, hit.instanceId);
});
```

`new THREE.Raycaster(origin, direction, near = 0, far = Infinity)`. `params`: `Line.threshold` (1, world units: lower it for fine lines), `Points.threshold` (1). `intersectObject(obj, recursive = true)`, `intersectObjects(list, recursive = true)`. Each hit: `distance`, `point`, `face` (with `normal`), `faceIndex`, `object`, `uv`, `instanceId` (instanced meshes), `batchId` (batched meshes). `layers` restricts what it tests.

Tips:

- Keep a list of pickable meshes; don't test the whole scene every move.
- Hover tests on `pointermove` are costly with big meshes: throttle to one per frame, or use a simplified invisible proxy mesh (`visible = false` objects are skipped, so set `material.visible = false` on the proxy instead, or use layers).
- `computeBoundsTree` (three-mesh-bvh) is not bundled; for heavy models, test against bounding boxes first.
- Distinguish a click from a drag: compare pointer-down and pointer-up positions (under 4 px = click), or orbit drags will select things.

### Hover highlight

```js
let hovered = null;
function setHover(obj) {
  if (hovered === obj) return;
  if (hovered) hovered.material.emissive.setHex(0x000000);
  hovered = obj;
  if (hovered) hovered.material.emissive.set(palette.accent).multiplyScalar(0.25);
  canvas.style.cursor = hovered ? 'pointer' : '';
}
```

Give each pickable mesh its own material (or use `OutlinePass` / instance colours) so highlighting one doesn't light them all.

## HTML on top of 3D

Words, buttons and labels belong in HTML: crisp, accessible, translatable.

| Way | How | Use |
|---|---|---|
| Plain overlay | Absolutely positioned HTML over the canvas | Titles, controls, panels |
| Projected labels | `vector.project(camera)` → screen x, y each frame; move an HTML element there | Pins on parts ("Ridge beam"), hotspots |
| `CSS2DRenderer` | Add-on: `CSS2DObject(element)` children follow objects; renderer draws on a div over the canvas | Many labels; they always face the screen |
| `CSS3DRenderer` | Add-on: HTML transformed in 3D with CSS | Flat HTML panels placed in the scene (a spec sheet on a wall) |
| `HTMLMesh` | Add-on: draws HTML into a canvas texture (simple elements only) | HTML in XR |
| `HTMLTexture` (core, **new**) and `InteractionManager` (add-on, **new**) | A live HTML element as a texture, using the browser's experimental HTML-in-canvas feature (`requestPaint`) | Experimental: only where the browser supports it; don't rely on it yet |

Projected label pattern:

```js
const v = new THREE.Vector3();
function placeLabel(el, object) {
  object.getWorldPosition(v).project(camera);
  const hidden = v.z > 1;   // behind the camera
  el.style.transform = `translate(-50%, -50%) translate(${(v.x * 0.5 + 0.5) * width}px, ${(-v.y * 0.5 + 0.5) * height}px)`;
  el.hidden = hidden;
}
```

Hide labels that are behind objects with a raycast from the camera if it matters.

## Keyboard and screen readers

A canvas is one opaque image to assistive technology. For every interactive scene:

- Every action you can do by clicking in 3D must also exist as an HTML control (a list of parts as buttons, a select for the view, "Next stage" buttons). Selecting in the list highlights in 3D and the reverse.
- Give the canvas a role and label: `<canvas role="img" aria-label="3D model of a timber wall frame, 3.6 m long">`, or `aria-hidden="true"` if an HTML description sits beside it.
- Keyboard: arrow keys to turn (`controls.listenToKeyEvents`), +/− to zoom, a visible "Reset view" button. The library viewer's buttons (`data-act="rotate|wire|reset|light"`) follow this.
- Focus visible on every control; 44 px touch targets.

## Touch

- `OrbitControls` handles one-finger rotate and two-finger pinch and pan.
- A full-page background scene must **not** take touch: leave `touch-action` alone so the page scrolls, and don't attach controls.
- An interactive viewer inside a page takes touch only inside its box (`touch-action: none` on the canvas). On phones, consider a "Tap to interact" overlay so a scrolling thumb doesn't get trapped turning a model.
- Pointer events (`pointerdown`, `pointermove`, `pointerup`) cover mouse, pen and touch in one API. Use `setPointerCapture` for drags.

## Pointer as an input (not a click)

`api.pointer` in designs is the pointer position from −1 to 1 over the host. Typical uses: camera parallax, a spotlight following the cursor, objects leaning towards the pointer, a shader uniform. Ease it (`damp`) so it never snaps, and do nothing on touch devices where there is no hover (check `matchMedia('(hover: hover)')`).

## XR

`three/addons/webxr/`: `VRButton`, `ARButton`, `XRButton`, controller and hand models (the model factories fetch profiles from a CDN by default: set a local path or skip them). `renderer.xr.enabled = true` and `setAnimationLoop` are required. AR placement of a model on a real floor (hit testing) is possible on Android Chrome; iOS uses USDZ through Quick Look (`USDZExporter`). Not a priority for this folder.
