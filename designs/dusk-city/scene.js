// City at dusk: a procedural grid of towers, taller towards the middle, with windows drawn by a shader from each
// face's world position (no textures), so every tower gets lit floors at the right scale. Streetlights and cars glow
// through a light bloom. Made here (15 Dec 2026).
import * as THREE from 'three';
import { addBloom, skyDome, rng } from '../_lib/fx.js';

const P = { blocks: 20, block: 14, street: 6, seed: 3, cars: 260 };

export default function build(api) {
  const { scene, camera, still } = api;
  const rnd = rng(P.seed), uTime = { value: 0 };
  scene.background = new THREE.Color(0x0e1230);
  scene.add(skyDome(0xf2925f, 0x5b3f78, 0x0e1230, 500));
  scene.fog = new THREE.FogExp2(0x3a2c55, 0.0055);
  camera.far = 900;
  scene.add(new THREE.HemisphereLight(0x8a86c8, 0x1a1420, 0.9));
  const sun = new THREE.DirectionalLight(0xff9a6a, 1.6);
  sun.position.set(-200, 40, -300);
  scene.add(sun);

  // towers: one instanced unit box, scaled per tower, base on the ground
  const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, metalness: 0.2 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp;\nvarying vec3 vWn;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        mat4 wm = modelMatrix;
        #ifdef USE_INSTANCING
          wm = modelMatrix * instanceMatrix;
        #endif
        vWp = (wm * vec4(transformed, 1.0)).xyz;
        vWn = normalize(mat3(wm) * objectNormal);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWp;
        varying vec3 vWn;
        uniform float uTime;
        float cellHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (abs(vWn.y) < 0.5 && vWp.y > 4.0) {
          float u = abs(vWn.x) > 0.5 ? vWp.z : vWp.x;
          vec2 cell = vec2(u / 2.6, vWp.y / 3.6);              // 2.6 m bays, 3.6 m floors
          vec2 f = fract(cell);
          vec2 id = floor(cell) + vec2(vWn.x * 71.0 + vWn.z * 37.0, 0.0);
          float pane = step(0.2, f.x) * step(f.x, 0.8) * step(0.28, f.y) * step(f.y, 0.82);
          float h = cellHash(id + floor(vWp.xz / 40.0) * 3.1);
          float on = step(0.62, fract(h * 7.0 + floor(uTime * 0.04 + h * 20.0) * 0.618));
          vec3 warm = mix(vec3(1.0, 0.68, 0.35), vec3(0.7, 0.82, 1.0), step(0.82, cellHash(id + 9.7)));
          totalEmissiveRadiance += warm * pane * on * (0.9 + 1.1 * cellHash(id + 2.3));
        }`);
  };
  const towers = [];
  const pitch = P.block + P.street, half = (P.blocks * pitch) / 2;
  for (let i = 0; i < P.blocks; i++) for (let j = 0; j < P.blocks; j++) {
    const cx = i * pitch - half + pitch / 2, cz = j * pitch - half + pitch / 2;
    const d = Math.hypot(cx, cz) / half;
    if (d > 1.05 || rnd() < 0.06) continue;                  // a few empty blocks for parks
    const tall = Math.exp(-d * d * 3.2);
    const split = rnd() < 0.55 ? 2 : 1, sub = P.block / split;
    for (let a = 0; a < split; a++) for (let b = 0; b < split; b++) {
      const w = sub * (0.7 + rnd() * 0.25), dd = sub * (0.7 + rnd() * 0.25);
      const h = 6 + rnd() ** 2.2 * 110 * tall + rnd() * 10;
      towers.push([cx - P.block / 2 + sub * (a + 0.5), cz - P.block / 2 + sub * (b + 0.5), w, h, dd]);
    }
  }
  const city = new THREE.InstancedMesh(unit, mat, towers.length);
  const o = new THREE.Object3D(), c = new THREE.Color();
  towers.forEach(([x, z, w, h, d], k) => {
    o.position.set(x, 0, z);
    o.scale.set(w, h, d);
    o.updateMatrix();
    city.setMatrixAt(k, o.matrix);
    city.setColorAt(k, c.setHSL(0.65 + rnd() * 0.06, 0.15, 0.13 + rnd() * 0.08));
  });
  scene.add(city);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), new THREE.MeshStandardMaterial({ color: 0x15131f, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // streetlights along every street, and cars running along them both ways
  const lamps = [];
  for (let k = 0; k <= P.blocks; k++) {
    const s = k * pitch - half;
    for (let u = -half; u <= half; u += 9) { lamps.push(s, 4, u, u, 4, s); }
  }
  const lampGeo = new THREE.BufferGeometry();
  lampGeo.setAttribute('position', new THREE.Float32BufferAttribute(lamps, 3));
  scene.add(new THREE.Points(lampGeo, new THREE.PointsMaterial({ color: 0xffc070, size: 1.1, sizeAttenuation: true })));
  const carGeo = new THREE.BoxGeometry(1.6, 0.6, 3.2);
  const cars = new THREE.InstancedMesh(carGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), P.cars);
  const carData = Array.from({ length: P.cars }, (_, k) => ({
    line: Math.floor(rnd() * (P.blocks + 1)) * pitch - half + (rnd() < 0.5 ? -1.4 : 1.4),
    alongX: rnd() < 0.5, dir: rnd() < 0.5 ? 1 : -1, off: rnd() * 2 * half, speed: 10 + rnd() * 14, k,
  }));
  carData.forEach((cd) => cars.setColorAt(cd.k, cd.dir > 0 ? c.set(0xfff2d0).multiplyScalar(3) : c.set(0xff3030).multiplyScalar(3)));
  scene.add(cars);
  const moveCars = (t) => {
    carData.forEach((cd) => {
      const u = ((cd.off + cd.dir * cd.speed * t) % (2 * half) + 2 * half) % (2 * half) - half;
      if (cd.alongX) { o.position.set(u, 0.4, cd.line); o.rotation.set(0, Math.PI / 2, 0); } else { o.position.set(cd.line, 0.4, u); o.rotation.set(0, 0, 0); }
      o.scale.setScalar(1);
      o.updateMatrix();
      cars.setMatrixAt(cd.k, o.matrix);
    });
    cars.instanceMatrix.needsUpdate = true;
  };

  addBloom(api, 0.45, 0.35, 0.85);
  return (dt, t) => {
    const time = still ? 40 : t + 40;
    uTime.value = time;
    moveCars(time);
    const a = -0.6 + time * 0.025 + api.pointer.x * 0.15;
    camera.position.set(Math.sin(a) * 270, 48 + api.pointer.y * 12, Math.cos(a) * 270);
    camera.lookAt(0, 38, 0);
  };
}
