# Performance

*three.js r187. `InstancedMesh` and `BatchedMesh` APIs checked in `vendor/three/src/objects/`.*

A 3D page has about 16 ms per frame at 60 Hz (8 ms at 120 Hz) for everything: your code, three.js, the GPU. Phones have a fraction of a laptop's GPU and get hot. Design for a mid-range phone, then add detail for big screens.

## Measure first

```js
console.log(renderer.info.render);    // { calls, triangles, points, lines, frame }
console.log(renderer.info.memory);    // { geometries, textures }
console.log(renderer.info.programs.length);
```

- `three/addons/libs/stats.module.js` (MIT) shows FPS and frame time while developing.
- Chrome DevTools → Performance, with CPU and GPU throttling, and a real phone over USB (`chrome://inspect`).
- `three/addons/inspector/` (new) is a renderer inspector panel for the WebGPU renderer.

### Budgets for our pages (mid-range phone)

| Thing | Comfortable | Upper limit |
|---|---|---|
| Draw calls per frame | under 100 | 300 |
| Triangles | under 300k | 1M |
| Textures in memory | under 50 MB GPU | 150 MB |
| Shadow-casting lights | 1 | 2 |
| Post-processing passes | 0 to 2 | 4 |
| Pixel ratio | min(devicePixelRatio, 2) | 2 |
| Page file (packed) | 2 to 6 MiB | 15 MiB |

## Draw calls: the main cost

Each mesh (per material) is a draw call with CPU overhead. 5 000 separate meshes kill a phone even if each is one triangle.

### InstancedMesh: many copies of one shape

```js
const stud = new THREE.BoxGeometry(0.045, 2.4, 0.09);         // 90 × 45 stud, 2.4 m
const mesh = new THREE.InstancedMesh(stud, timber, count);
const m = new THREE.Matrix4();
for (let i = 0; i < count; i++) {
  m.makeTranslation(i * 0.45, 1.2, 0);                       // 450 mm centres
  mesh.setMatrixAt(i, m);
  mesh.setColorAt(i, colour.setHSL(0.08, 0.4, 0.55 + Math.random() * 0.06));   // subtle variation
}
mesh.instanceMatrix.needsUpdate = true;
mesh.instanceColor.needsUpdate = true;
mesh.computeBoundingSphere();   // or culling and raycasts use the base shape's bounds
```

- One draw call for all of them. Raycasts give `hit.instanceId`.
- `mesh.count` can be lowered to hide the tail (grow a frame stud by stud).
- Moving every frame: `mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)`.
- Per-instance data beyond colour: an `InstancedBufferAttribute` on the geometry, read in a shader.

### BatchedMesh: many different shapes, one material

```js
const batch = new THREE.BatchedMesh(maxInstances, maxVertices, maxIndices, material);
const boxId = batch.addGeometry(new THREE.BoxGeometry(1, 1, 1));
const coneId = batch.addGeometry(new THREE.ConeGeometry(0.5, 1));
const a = batch.addInstance(boxId); batch.setMatrixAt(a, matrixA); batch.setColorAt(a, colourA);
const b = batch.addInstance(coneId); batch.setMatrixAt(b, matrixB);
```

Methods (r187): `addGeometry(geometry, reservedVertexCount, reservedIndexCount)`, `setGeometryAt`, `deleteGeometry`, `addInstance(geometryId)`, `deleteInstance`, `setMatrixAt`, `getMatrixAt`, `setColorAt`, `getColorAt`, `setVisibleAt`, `getVisibleAt`, `setGeometryIdAt`, `getGeometryIdAt`, `getGeometryRangeAt`, `getBoundingBoxAt`, `getBoundingSphereAt`, `setInstanceCount`, `setGeometrySize`, `optimize()`, `setCustomSort(fn)`, `perObjectFrustumCulled`, `sortObjects`. Good for a whole house of mixed parts in one material (with colours or a texture atlas).

### Merging static geometry

Parts that never move separately and share a material: `mergeGeometries` (`03-geometry.md`). One mesh, one draw call, but you lose per-part picking (keep a lookup of index ranges if you need it).

### Fewer materials

Each different material is a state change and possibly a different shader. Share materials; use vertex or instance colours for variety; use a texture atlas for many surfaces.

## Triangles and detail

- Segment counts only as high as the camera can see. A 0.1 m bolt doesn't need 64 segments.
- `LOD`: `const lod = new THREE.LOD(); lod.addLevel(high, 0); lod.addLevel(mid, 20); lod.addLevel(low, 60);` swaps by distance.
- `SimplifyModifier` (add-on) or `meshopt_simplifier.module.js` (bundled, MIT) reduce models.
- Normal maps give detail without triangles.

## Pixels: fill rate

Phones often choke on pixels, not geometry.

- Cap pixel ratio at 2; consider 1.5 on phones for heavy scenes.
- **Adaptive resolution:** measure frame time; if over budget for a second, lower `renderer.setPixelRatio` step by step; raise it back when there is headroom.
- Expensive per pixel: `MeshPhysicalMaterial` with transmission, many lights, shadows with large radius, post-processing, big transparent overlapping planes (overdraw), full-screen shaders with loops.
- Render a smaller canvas and scale up for full-screen background effects (`setSize(w / 2, h / 2, false)` with CSS at 100%).

## CPU per frame

- No allocation in the loop: create `Vector3`, `Matrix4`, `Color` once outside and reuse (`tmp.set(…)`). Garbage collection pauses cause stutters.
- `object.matrixAutoUpdate = false` plus `updateMatrix()` once for static objects (or `scene.matrixWorldAutoUpdate = false` if you manage it).
- `frustumCulled` stays on unless you change positions in a shader (then set a big bounding sphere or turn culling off for that mesh).
- Don't traverse the scene every frame; keep arrays of what you animate.
- Raycast against a small list, not the scene.

## Loading and start-up

- First frame stalls while shaders compile. `await renderer.compileAsync(scene, camera)` before revealing the canvas, then fade it in.
- Show a light preloader or poster image while large assets decode; the viewer sets `data-ready` when done.
- Decode textures off the main thread: `ImageBitmapLoader`, or `createImageBitmap` on the data URL's blob.
- Big packed pages (5 to 15 MiB) parse slowly on phones: keep pages small; link to heavier ones instead of putting everything in one.

## Stop when nobody is looking

The kit pauses on `IntersectionObserver` (off screen), `visibilitychange` (tab hidden) and reduced motion. Also:

- For static views (an orbit viewer with no auto-rotate), render on demand: draw only on `controls` `change` events and when something loads.
- Several scenes on one page: browsers keep only about 8 to 16 WebGL contexts; the oldest is lost silently. Prefer one renderer with scissor viewports for many small views (`renderer.setScissor`, `setViewport`, `setScissorTest(true)`), or dispose scenes as they leave the screen. The gallery index uses JPEG thumbnails for exactly this reason.

## Context loss

Phones drop WebGL under memory pressure. Listen on the canvas:

```js
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); renderer.setAnimationLoop(null); });
canvas.addEventListener('webglcontextrestored', () => { renderer.setAnimationLoop(loop); });
```

three.js restores its own resources; your render targets and data textures may need re-creating.

## Disposal

Nothing on the GPU is freed by removing objects from the scene. When a scene or object is finished:

```js
disposeObject(root);       // kit.js: geometries, materials, all texture slots
renderer.renderLists.dispose();
composer?.dispose();
pmremTarget?.dispose();
renderer.dispose();        // when the whole canvas goes
```

Watch `renderer.info.memory` rise and fall while you add and remove things; if it only rises, something leaks.

## Quick wins checklist

1. Pixel ratio capped at 2.
2. One shadow light, tight shadow box, 1024 map, `autoUpdate = false` if static.
3. Repeated parts instanced.
4. Shared materials.
5. Textures 1k, power of two.
6. No allocation in the frame loop.
7. Pause off screen and in hidden tabs.
8. Post-processing only where it earns its cost; off on phones if frame time is tight.
9. `compileAsync` before reveal.
10. Dispose on leave.
