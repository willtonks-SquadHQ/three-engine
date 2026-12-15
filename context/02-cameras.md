# Cameras

*three.js r187.*

The camera decides what is in the picture and how it feels. Lens choice does as much for a 3D scene as framing does for a photograph.

## PerspectiveCamera

`new THREE.PerspectiveCamera(fov = 50, aspect = 1, near = 0.1, far = 2000)` (defaults from `src/cameras/PerspectiveCamera.js`).

- `fov`: the **vertical** field of view in degrees.
- `aspect`: width ÷ height of the canvas. Update it on every resize, then call `camera.updateProjectionMatrix()`.
- `near`, `far`: nothing closer than `near` or further than `far` is drawn.
- `zoom` (default 1): a digital zoom; changes the picture without moving the camera.
- `filmGauge` (default 35, mm) and `filmOffset`: used by `setFocalLength`.

### Lens feel: fov and focal length

three.js can talk in photographers' terms: `camera.setFocalLength(mm)` sets the fov for a lens of that focal length on a 35 mm frame, and `camera.getFocalLength()` reads it back. Vertical fov on full-frame film (24 mm tall):

| Focal length | Vertical fov | Feel | Use for |
|---|---|---|---|
| 14 mm | 81° | Dramatic, stretched edges | Rarely; tight interiors, a sense of speed |
| 24 mm | 53° | Wide, roomy | Interiors, a whole room or site |
| 35 mm | 38° | Natural, slightly wide | Default for scenes people move around in |
| 50 mm | 27° | "What the eye sees" | Product and object shots |
| 85 mm | 16° | Flattering, compressed | Hero objects, portraits of a product |
| 135 mm+ | 10° and less | Flat, almost orthographic | Architectural elevations, calm product turntables |

Our viewer uses fov 35° (about 37 mm): wide enough to see a whole object, tight enough not to bend it. Wide lenses exaggerate depth and make things near the camera look huge; long lenses flatten and calm a scene.

### Fitting an object in view

To fill the view with something of bounding-sphere radius `r`:

```js
const box = new THREE.Box3().setFromObject(object);
const sphere = box.getBoundingSphere(new THREE.Sphere());
const fov = THREE.MathUtils.degToRad(camera.fov);
const fit = Math.min(fov, 2 * Math.atan(Math.tan(fov / 2) * camera.aspect));   // the narrower of vertical and horizontal fov
const distance = (sphere.radius * 1.15) / Math.sin(fit / 2);                     // 1.15 leaves a margin
camera.position.copy(sphere.center).add(new THREE.Vector3(1, 0.6, 1).normalize().multiplyScalar(distance));
camera.lookAt(sphere.center);
camera.near = distance / 100;
camera.far = distance * 100;
camera.updateProjectionMatrix();
```

`kit/viewer.js` (`frame()`) does exactly this, which is why library shapes can be any size.

On a portrait phone the horizontal fov is the narrow one; the `Math.min` above handles it. Test at 375 px wide.

## OrthographicCamera

`new THREE.OrthographicCamera(left = -1, right = 1, top = 1, bottom = -1, near = 0.1, far = 2000)`.

No perspective: things stay the same size however far away. Use for:

- isometric or axonometric drawings (classic "architect's model" look),
- plans and elevations of a building,
- 2D-style games and UI in 3D,
- shadow cameras (directional lights use one internally).

Keep the box matched to the canvas shape:

```js
const viewHeight = 10;   // world units visible top to bottom
function resize(w, h) {
  const aspect = w / h;
  camera.left = -viewHeight * aspect / 2;
  camera.right = viewHeight * aspect / 2;
  camera.top = viewHeight / 2;
  camera.bottom = -viewHeight / 2;
  camera.updateProjectionMatrix();
}
```

**True isometric**: rotate the camera 45° around Y and about 35.264° (`Math.atan(1 / Math.sqrt(2))`) down. A "game isometric" uses 30° down.

```js
camera.position.set(10, 10 * Math.tan(Math.atan(1 / Math.sqrt(2))) * Math.SQRT2, 10);
camera.lookAt(0, 0, 0);
```

Zoom an orthographic camera with `camera.zoom` (then `updateProjectionMatrix()`), not by moving it.

## Other cameras

| Class | Use |
|---|---|
| `ArrayCamera` | Several viewports in one render (split screen, XR) |
| `CubeCamera(near, far, renderTarget)` | Renders six directions into a cube texture: live reflections |
| `StereoCamera` | Left/right eye pair for the stereo effects |

## near, far and z-fighting

The depth buffer has limited precision, spread unevenly: most of it sits close to `near`. If `near` is tiny and `far` huge, distant surfaces that nearly touch flicker through each other (**z-fighting**).

- Keep the ratio `far / near` as small as the scene allows: under about 10 000 is comfortable.
- Raise `near` before lowering `far`: `near = 0.01` with `far = 1000` is far worse than `near = 0.5`.
- For coplanar surfaces (a decal on a wall, a road on the ground), lift one slightly or use `material.polygonOffset = true; polygonOffsetFactor = -1; polygonOffsetUnits = -1`.
- For whole-city scales, r187's `reversedDepthBuffer: true` renderer option or `logarithmicDepthBuffer: true` help (the latter costs performance and breaks some effects).

## Camera rigs

A rig is a small tree of groups that makes camera moves easy to express.

```js
const yaw = new THREE.Group();        // turns left and right
const pitch = new THREE.Group();      // tilts up and down
yaw.add(pitch);
pitch.add(camera);
camera.position.z = 8;                // distance from the pivot
scene.add(yaw);
// in the frame function:
yaw.rotation.y += dt * 0.2;
pitch.rotation.x = THREE.MathUtils.lerp(pitch.rotation.x, -api.pointer.y * 0.3, 1 - Math.exp(-dt * 4));
```

Patterns:

- **Turntable:** rotate the object, not the camera; the lighting stays put and reflections move.
- **Orbit:** `OrbitControls` (`10-interaction.md`); with `enableDamping = true` call `controls.update()` every frame.
- **Dolly along a path:** a `CatmullRomCurve3` and `getPointAt(p)` for position, a second curve or a fixed point for where it looks (`24-recipes.md`).
- **Parallax from the pointer:** offset the camera a little by `api.pointer`, ease towards it, and look at the same point.
- **Scroll-driven:** map scroll progress 0 to 1 onto the path (`09-animation.md`).

### Smoothing a camera move

Frame-rate independent easing towards a goal:

```js
const k = 1 - Math.exp(-dt * 5);              // 5 = how quickly it catches up
camera.position.lerp(goal, k);
// or THREE.MathUtils.damp(current, target, lambda, dt) for single numbers
```

### Looking at something while moving

`camera.lookAt(target)` every frame. To ease the look target too, keep a `Vector3` that lerps towards the real target and look at that.

## Camera and the page

- Never let the camera end up inside an object: clamp distance (`controls.minDistance`) and polar angle (`controls.maxPolarAngle = Math.PI / 2 - 0.05` stops it going under the floor).
- On phones keep the subject in the upper two thirds: text and controls sit at the bottom.
- `camera.layers` can hide objects from one camera only (a helper you see while editing but the thumbnail does not).
