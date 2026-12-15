# Recipes

*Short patterns for three.js r187, written for this folder. Shapes: `export default function build(ctx)` (`ctx.palette`, `ctx.renderer`, `ctx.scene`, `ctx.still`). Designs: `export default function build(api)` returning `frame(dt, t)`. Each is our own writing. Brought across from `06-skills/three-engine/references/recipes.md` and expanded; in 07 the loaders and every add-on are available.*

## Shapes and scenes

### Minimal library shape

```js
import * as THREE from 'three';
export default function build(ctx) {
  const mat = new THREE.MeshStandardMaterial({ color: ctx.palette.accent, roughness: 0.35, metalness: 0.1 });
  return new THREE.Mesh(new THREE.TorusKnotGeometry(1, 0.32, 220, 32, 2, 3), mat);
}
```

### Shape with gentle motion

```js
export default function build(ctx) {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 24, 120), new THREE.MeshStandardMaterial({ color: ctx.palette.metal, metalness: 1, roughness: 0.25 }));
  group.add(ring);
  return { object: group, frame: (dt, t) => { ring.rotation.x = Math.sin(t * 0.6) * 0.4; } };
}
```

### Minimal design

```js
import * as THREE from 'three';
export default function build(api) {
  const { scene, camera, palette } = api;
  scene.background = palette.stage.clone();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 1.2));
  camera.position.set(0, 1.5, 6); camera.lookAt(0, 0.5, 0);
  const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 5), new THREE.MeshPhysicalMaterial({ color: palette.accent, roughness: 0.2, clearcoat: 1 }));
  scene.add(blob);
  return (dt) => { blob.rotation.y += dt * 0.3; };
}
```

Note: `mount` (and so `runDesign`) calls `build(api)` synchronously. A design that awaits assets must start the load inside `build`, return a frame function at once, and add things when they arrive (see "Loading inside a design" below).

### Loading inside a design

```js
export default function build(api) {
  let mixer = null;
  loadGLB(foxUrl).then((gltf) => {
    api.scene.add(gltf.scene);
    mixer = new THREE.AnimationMixer(gltf.scene);
    mixer.clipAction(gltf.animations[0]).play();
    if (api.still) (api.render || (() => api.renderer.render(api.scene, api.camera)))();   // redraw the still frame once loaded
  });
  return (dt) => mixer?.update(dt);
}
```

## Camera

### Scroll drives the camera

```js
let goal = 0, now = 0;
function read() {
  const box = api.host.getBoundingClientRect();
  goal = THREE.MathUtils.clamp(-box.top / Math.max(1, box.height - innerHeight), 0, 1);
}
addEventListener('scroll', read, { passive: true }); read();
return (dt) => {
  now = THREE.MathUtils.damp(now, goal, 5, dt);
  camera.position.set(Math.sin(now * Math.PI) * 6, 2 + now * 3, 9 - now * 5);
  camera.lookAt(0, 0, 0);
};
```

Host `300vh`, canvas `position: sticky; top: 0; height: 100svh`.

### Camera along a path

```js
const path = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 2, 10), new THREE.Vector3(4, 3, 4), new THREE.Vector3(0, 1.5, -2)]);
const at = new THREE.Vector3();
// p from 0 to 1:
path.getPointAt(p, at); camera.position.copy(at); camera.lookAt(0, 1, 0);
```

### Pointer parallax

```js
const base = camera.position.clone(), goal = new THREE.Vector3();
return (dt) => {
  goal.set(base.x + api.pointer.x * 0.6, base.y + api.pointer.y * 0.3, base.z);
  camera.position.lerp(goal, 1 - Math.exp(-dt * 3));
  camera.lookAt(0, 0.5, 0);
};
```

### Fit any object

See `02-cameras.md`; the viewer's `frame()` does it for library shapes.

## Light and look

### Studio product look

```js
renderer.toneMapping = THREE.NeutralToneMapping;
scene.environment = await studioEnvironment(renderer);    // kit.js
const key = new THREE.DirectionalLight(0xffffff, 2.5); key.position.set(3, 5, 2); key.castShadow = true;
const floor = new THREE.Mesh(new THREE.CircleGeometry(6, 64), new THREE.ShadowMaterial({ opacity: 0.2 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
```

### HDRI lighting and backdrop

```js
const { env, background } = await loadHDR(hdrUrl, renderer);
scene.environment = env; scene.background = background; scene.backgroundBlurriness = 0.2;
```

### Sun from compass angles

See `05-light-and-shadow.md` ("Australian sun angles").

### Fake contact shadow with no shadow map

```js
const c = document.createElement('canvas'); c.width = c.height = 128;
const g = c.getContext('2d'), grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
grd.addColorStop(0, 'rgba(0,0,0,0.45)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
const blob = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
blob.rotation.x = -Math.PI / 2; blob.position.y = 0.001;
```

### Soft lighting with no image file

A `HemisphereLight` with sky and ground colours from the palette plus one `DirectionalLight`; for metal and glass, a panel scene through `PMREMGenerator.fromScene` (`08-environment-and-sky.md`).

## Interaction

### What's under the pointer

```js
const ray = new THREE.Raycaster();
api.host.addEventListener('pointerdown', () => {
  ray.setFromCamera(api.pointer, camera);
  const hit = ray.intersectObjects(group.children, false)[0];
  if (hit) select(hit.object, hit.instanceId);
});
```

Anything pickable also needs an HTML control.

### Orbit viewer in a design

```js
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.maxPolarAngle = Math.PI / 2 - 0.05; controls.autoRotate = !api.still;
return () => controls.update();
```

### Exploded view slider

```js
parts.forEach((p) => { p.userData.home = p.position.clone(); p.userData.dir = p.position.clone().normalize(); });
slider.addEventListener('input', () => {
  const t = slider.valueAsNumber;
  parts.forEach((p) => p.position.copy(p.userData.home).addScaledVector(p.userData.dir, t * 1.5));
  render();
});
```

## Many things

### Thousands of copies

```js
const mesh = new THREE.InstancedMesh(geometry, material, COUNT);
const dummy = new THREE.Object3D();
for (let i = 0; i < COUNT; i++) { dummy.position.set(x, y, z); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); }
mesh.instanceMatrix.needsUpdate = true;
mesh.computeBoundingSphere();
```

### Grow a structure piece by piece

```js
mesh.count = 0;
return (dt, t) => { mesh.count = Math.min(COUNT, Math.floor(t * 40)); };
// reduced motion: set mesh.count = COUNT in build
```

### Scatter on a surface

```js
const sampler = new MeshSurfaceSampler(ground).build();
for (let i = 0; i < COUNT; i++) { sampler.sample(dummy.position, n); dummy.lookAt(dummy.position.clone().add(n)); dummy.updateMatrix(); grass.setMatrixAt(i, dummy.matrix); }
```

## Shaders

### Shader skeleton

```js
const material = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uTint: { value: new THREE.Color() } },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform float uTime; uniform vec3 uTint; varying vec2 vUv;
    void main() { gl_FragColor = vec4(uTint * (0.6 + 0.4 * sin(vUv.x * 12.0 + uTime)), 1.0);
      #include <colorspace_fragment>
    }`,
});
```

### Full-screen backdrop shader

```js
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);   // vertexShader: gl_Position = vec4(position.xy, 0.0, 1.0);
quad.frustumCulled = false;
scene.add(quad);
api.onResize.push((w, h) => material.uniforms.uAspect.value = w / h);
```

### Patch a standard material (dissolve)

```js
mat.onBeforeCompile = (s) => {
  s.uniforms.uCut = uniforms.uCut;
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform float uCut;\nfloat h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}')
    .replace('#include <dithering_fragment>', `#include <dithering_fragment>
      float n = h(floor(vViewPosition.xy * 40.0));
      if (n < uCut) discard;
      if (n < uCut + 0.04) gl_FragColor.rgb = vec3(1.0, 0.5, 0.2) * 3.0;`);
};
```

(`vViewPosition` exists in Standard's fragment shader; for a stable world-space pattern pass a varying of the world position instead.)

## Post-processing

```js
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.4, 0.5, 0.85));
composer.addPass(new OutputPass());                 // always last
api.onResize.push((w, h) => { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); });
api.render = () => composer.render();
```

## Words in 3D

Real words in HTML. For a label in the scene: canvas texture on a plane or `Sprite` (`15-text-lines-points.md`); for 3D letters: `TextGeometry` with a font from `assets/fonts/`.

## Models

```js
import url from 'asset:models/wooden-crate/….glb';
const gltf = await loadGLB(url);
gltf.scene.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
return gltf.scene;
```

Meshopt-compressed models: `import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'` and set it on a `GLTFLoader`. Draco and KTX2 don't work in packed pages (`07-models-and-loaders.md`).

## Builder

### Studs along a wall

```js
const stud = new THREE.BoxGeometry(0.045, 2.4 - 0.135, 0.09);    // 90 × 45, between one bottom and two top plates
const n = Math.floor(3.6 / 0.45) + 1;
const studs = new THREE.InstancedMesh(stud, timber, n);
for (let i = 0; i < n; i++) { m.makeTranslation(Math.min(i * 0.45, 3.6 - 0.0225), 0.045 + (2.4 - 0.135) / 2, 0); studs.setMatrixAt(i, m); }
```

### Plan to massing

See `18-builder-3d.md` ("Plan to 3D").

### Construction sequence

```js
parts.forEach((p) => p.visible = p.userData.stage <= stage);
// animate the newest stage in: drop from 0.5 m with an outBack ease over 0.6 s; reduced motion: no drop
```

## Cleaning up

```js
const handle = mount(host, build);
// later
handle.dispose();     // plus disposeObject(root) for textures, composer.dispose(), pmrem targets
```
