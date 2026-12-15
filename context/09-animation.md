# Animation and motion

*three.js r187. Animation system checked in `vendor/three/src/animation/`.*

## Three ways to move things

| Way | Best for |
|---|---|
| **Code in the frame function** (`frame(dt, t)`) | Spins, bobs, orbits, procedural motion, anything driven by time, pointer or scroll |
| **Keyframe clips** (`AnimationMixer`) | Animation made in Blender and loaded with a glTF; precise timed sequences you author as data |
| **Shaders** (`uTime` uniform) | Thousands of moving things at once: grass, water, particles, flags |

In this folder, shapes return `{ object, frame(dt, t) }` and designs return `frame(dt, t)` from `build(api)`. `dt` is seconds since the last frame (capped by the kit), `t` is seconds since start. Neither is called under reduced motion.

## Frame-function motion that feels good

```js
return (dt, t) => {
  spinner.rotation.y += dt * 0.6;                          // constant speed: radians per second
  bob.position.y = 0.2 + Math.sin(t * 1.5) * 0.05;         // gentle float
  ring.rotation.x = Math.sin(t * 0.7) * 0.3;               // sway
};
```

### Easing towards a target (the most useful line in 3D)

```js
const k = 1 - Math.exp(-dt * speed);           // speed ≈ 3 (lazy) to 12 (snappy); frame-rate independent
current.lerp(target, k);                       // Vector3, Color
q.slerp(targetQuaternion, k);                  // rotations
value = THREE.MathUtils.damp(value, goal, speed, dt);   // numbers
```

Plain `lerp(target, 0.1)` per frame runs twice as fast at 120 Hz. Always use the `exp(-dt * speed)` form.

### Springs (overshoot and settle)

```js
let x = 0, v = 0;
function spring(target, dt, stiffness = 120, damping = 14) {
  const a = stiffness * (target - x) - damping * v;
  v += a * dt; x += v * dt;
  return x;
}
```

Springs give life to UI-like motion: a card popping forward, a door swinging shut. Sub-step if `dt` is large (`for (let i = 0; i < 4; i++) spring(target, dt / 4)`).

### Easing curves for timed moves

For a move that takes a fixed time (camera from A to B in 1.2 s):

```js
const ease = {
  inOutCubic: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
  outExpo: (p) => (p === 1 ? 1 : 1 - Math.pow(2, -10 * p)),
  outBack: (p) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); },
};
let clock = 0;
return (dt) => {
  clock = Math.min(1, clock + dt / 1.2);
  camera.position.lerpVectors(from, to, ease.inOutCubic(clock));
};
```

`three/addons/libs/tween.module.js` (tween.js, MIT) is bundled if you prefer a tween library: `new TWEEN.Tween(obj.position).to({ y: 2 }, 800).easing(TWEEN.Easing.Cubic.Out).start()` and call `TWEEN.update()` each frame (or a `TWEEN.Group`).

## Motion principles (from animation, applied to 3D)

- **Ease in and out.** Nothing real starts or stops instantly.
- **Overlap and follow-through.** Parts don't all stop together: a crane's hook keeps swinging after the jib stops.
- **Anticipation.** A small move the other way before a big move (a wind-up) makes it readable.
- **Stagger.** Bring a group in with delays (`delay = index * 0.05`) instead of all at once: a frame of studs going up one by one reads as "being built".
- **Secondary motion.** A slow drift of dust, a breathing scale on the hero, a light flicker: makes a still scene feel alive. Keep it subtle.
- **Arcs.** Natural motion follows curves, not straight lines (move along a `QuadraticBezierCurve3`).
- **Timing.** UI-like moves 200 to 500 ms; camera moves 0.8 to 2 s; ambient loops 6 to 20 s.
- **Restraint.** One thing moving draws the eye. Ten things moving is noise.

## Keyframe animation (AnimationMixer)

```js
const mixer = new THREE.AnimationMixer(root);
const walk = mixer.clipAction(gltf.animations.find((c) => c.name === 'Walk'));
const idle = mixer.clipAction(gltf.animations.find((c) => c.name === 'Idle'));
idle.play();
// later: idle.crossFadeTo(walk.reset().play(), 0.4, false);
return (dt) => mixer.update(dt);
```

`AnimationMixer(root)`: `clipAction(clip, optionalRoot, blendMode)`, `existingAction(clip)`, `stopAllAction()`, `update(dt)`, `setTime(t)`, `uncacheClip`, `uncacheRoot`, `uncacheAction`. Its `timeScale` speeds everything.

`AnimationAction` (r187): `play()`, `stop()`, `reset()`, `isRunning()`, `startAt(time)`, `setLoop(mode, repetitions)` (`LoopOnce`, `LoopRepeat`, `LoopPingPong`), `clampWhenFinished` (hold the last frame), `fadeIn(d)`, `fadeOut(d)`, `crossFadeFrom(action, d, warp)`, `crossFadeTo(action, d, warp)`, `setEffectiveWeight(w)`, `setEffectiveTimeScale(s)`, `setDuration(d)`, `syncWith(action)`, `halt(d)`, `warp(start, end, d)`, `time`, `weight`, `timeScale`, `enabled`, `paused`.

The mixer fires `'finished'` (for `LoopOnce`) and `'loop'` events: `mixer.addEventListener('finished', (e) => …)`.

### Making clips in code

```js
const times = [0, 1, 2];
const track = new THREE.VectorKeyframeTrack('.position', times, [0, 0, 0,  0, 1, 0,  0, 0, 0]);
const turn = new THREE.QuaternionKeyframeTrack('.quaternion', [0, 2], [...new THREE.Quaternion().toArray(), ...new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI).toArray()]);
const clip = new THREE.AnimationClip('hop', 2, [track, turn]);
```

Track types: `NumberKeyframeTrack`, `VectorKeyframeTrack`, `QuaternionKeyframeTrack`, `ColorKeyframeTrack`, `BooleanKeyframeTrack`, `StringKeyframeTrack`. Track names use the property path: `'Door.rotation[y]'`, `'.material.opacity'`, `'Wheel_FL.quaternion'`. Interpolation: `InterpolateLinear` (default), `InterpolateDiscrete` (steps), `InterpolateSmooth`, `InterpolateBezier` (new in recent releases). `AnimationClipCreator` (add-on) makes rotation, shake, pulse, scale, visibility clips.

Clips are data: a builder "construction sequence" (slab, frame, roof, cladding) can be a clip of visibility and position tracks, scrubbed with `mixer.setTime(t)` from a slider.

### Morph targets and skins

- **Morph targets** (blend shapes): `mesh.morphTargetInfluences[i] = 0..1`; names in `mesh.morphTargetDictionary`. Good for shape changes (a roof pitch morph, a facial expression).
- **Skinned meshes** (bones): animated by clips; `SkeletonHelper(root)` shows the bones; `CCDIKSolver` (add-on) for inverse kinematics.

## Scroll-driven 3D

The pattern behind most "Awwwards" 3D sites:

```js
let goal = 0, now = 0;
function read() {
  const r = host.getBoundingClientRect();
  goal = THREE.MathUtils.clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1);
}
addEventListener('scroll', read, { passive: true });
read();
return (dt) => {
  now = THREE.MathUtils.damp(now, goal, 6, dt);     // smooth, never jumps
  path.getPointAt(now, camera.position);
  camera.lookAt(focus);
  stages.forEach((s, i) => s.visible = now >= i / stages.length);
};
```

- Host tall (`300vh`), canvas `position: sticky; top: 0; height: 100svh`.
- Break the 0..1 progress into chapters: `const local = THREE.MathUtils.clamp((now - start) / (end - start), 0, 1)`.
- Under reduced motion, show the end state (or each chapter as a still) and let the page scroll normally.
- CSS scroll-driven animations (`animation-timeline: scroll()`) can drive HTML on top; three.js reads the same progress from the scroll position.

## Physics

`three/addons/physics/` has wrappers for Rapier, Jolt and Ammo, but **all three fetch their WebAssembly engine from a CDN** (`RapierPhysics.js` imports `https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@…`). That breaks our no-network rule, so they are not usable in packed pages as they are.

For our pages, write small physics by hand: gravity, bounce on the floor, simple sphere and box collisions, springs, verlet ropes and cloth. `examples/jsm/math/Octree.js` and `Capsule.js` give fast collision for walking around a model (the "first-person in a house" pattern), with no engine.

```js
// Falling boxes, floor bounce, no engine.
const g = -9.8;
bodies.forEach((b) => {
  b.v.y += g * dt;
  b.mesh.position.addScaledVector(b.v, dt);
  if (b.mesh.position.y < b.half) { b.mesh.position.y = b.half; b.v.y *= -0.4; b.v.x *= 0.9; b.v.z *= 0.9; }
});
```

## Reduced motion

The kit draws one frame under `prefers-reduced-motion: reduce` and never calls `frame`. So:

- Set every object to a good resting pose in `build` (not only in `frame`).
- Anything that should be seen (an exploded view, a finished construction sequence) must be visible in that first frame.
- Offer a "Play" button for motion a reduced-motion visitor may still want, and only run it on request.
