// Flocking paper planes: 240 folded paper darts following three boids rules (keep apart, line up, stay together),
// plus a soft pull home and a slow wind. One InstancedMesh; each plane faces along its velocity and banks into turns.
// Made here (15 Dec 2026).
import * as THREE from 'three';
import { skyDome, rng } from '../_lib/fx.js';

const P = { count: 240, see: 5, apart: 2.4, speed: 5.5, home: 11, seed: 12 };

function planeGeometry() {
  const nose = [0, 0, 0.6], tl = [-0.42, 0.06, -0.45], tr = [0.42, 0.06, -0.45], tail = [0, 0, -0.42], keel = [0, -0.16, -0.42];
  const pos = [nose, tl, tail, nose, tail, tr, nose, tail, keel, nose, keel, tail].flat();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

export default function build(api) {
  const { scene, camera, palette, still } = api;
  const rnd = rng(P.seed);
  scene.background = new THREE.Color(0x6d9cc6);
  scene.add(skyDome(0xf6d9b8, 0x9cc0dc, 0x4f86ba, 300));
  scene.fog = new THREE.Fog(0xb9cfe0, 40, 110);
  camera.far = 400;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xc9b9a0, 1.6));
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.2);
  sun.position.set(10, 20, 8);
  scene.add(sun);

  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, flatShading: true, side: THREE.DoubleSide });
  const flock = new THREE.InstancedMesh(planeGeometry().scale(1.5, 1.5, 1.5), mat, P.count);
  flock.frustumCulled = false;
  const pos = [], vel = [], c = new THREE.Color();
  for (let i = 0; i < P.count; i++) {
    pos.push(new THREE.Vector3((rnd() - 0.5) * 14, (rnd() - 0.5) * 6, (rnd() - 0.5) * 14));
    vel.push(new THREE.Vector3(rnd() - 0.5, (rnd() - 0.5) * 0.3, rnd() - 0.5).setLength(P.speed));
    flock.setColorAt(i, i % 11 === 0 ? c.copy(palette.accent) : i % 17 === 0 ? c.copy(palette.accent2) : c.set(0xfbf7ef));
  }
  scene.add(flock);
  const sep = new THREE.Vector3(), ali = new THREE.Vector3(), coh = new THREE.Vector3(), d = new THREE.Vector3(), acc = new THREE.Vector3();
  const lastAcc = pos.map(() => new THREE.Vector3());
  const o = new THREE.Object3D(), ahead = new THREE.Vector3(), side = new THREE.Vector3(), centre = new THREE.Vector3();
  const step = (dt, t) => {
    for (let i = 0; i < P.count; i++) {
      sep.set(0, 0, 0); ali.set(0, 0, 0); coh.set(0, 0, 0);
      let n = 0;
      for (let j = 0; j < P.count; j++) {
        if (i === j) continue;
        d.subVectors(pos[i], pos[j]);
        const dist = d.length();
        if (dist < P.see) {
          n++;
          ali.add(vel[j]);
          coh.add(pos[j]);
          if (dist < P.apart) sep.addScaledVector(d, 1 / Math.max(dist * dist, 0.01));
        }
      }
      acc.set(0, 0, 0);
      if (n) {
        acc.addScaledVector(ali.divideScalar(n).sub(vel[i]), 0.9);
        acc.addScaledVector(coh.divideScalar(n).sub(pos[i]), 0.8);
      }
      acc.addScaledVector(sep, 2.5);
      const out = pos[i].length() - P.home;
      if (out > 0) acc.addScaledVector(pos[i], -out * 0.6 / pos[i].length());
      acc.addScaledVector(pos[i], -0.05);                          // a gentle pull to the middle at any distance
      acc.y -= pos[i].y * 0.08;                                     // keep the flock in a layer
      acc.x += Math.sin(t * 0.2 + pos[i].z * 0.05) * 0.6;           // slow wind
      vel[i].addScaledVector(acc, dt).clampLength(P.speed * 0.6, P.speed * 1.3);
      lastAcc[i].lerp(acc, 0.1);
    }
    for (let i = 0; i < P.count; i++) pos[i].addScaledVector(vel[i], dt);
  };
  const place = () => {
    centre.set(0, 0, 0);
    for (let i = 0; i < P.count; i++) {
      o.position.copy(pos[i]);
      o.lookAt(ahead.copy(pos[i]).add(vel[i]));
      side.crossVectors(vel[i], o.up).normalize();
      o.rotateZ(THREE.MathUtils.clamp(lastAcc[i].dot(side) * 0.25, -0.8, 0.8));   // bank into the turn
      o.updateMatrix();
      flock.setMatrixAt(i, o.matrix);
      centre.add(pos[i]);
    }
    flock.instanceMatrix.needsUpdate = true;
    centre.divideScalar(P.count);
  };
  for (let k = 0; k < 240; k++) step(1 / 30, k / 30);   // settle into a flock before the first frame
  place();
  const camAt = centre.clone();
  return (dt, t) => {
    if (!still) { step(Math.min(dt, 1 / 30), t); place(); }
    camAt.lerp(centre, still ? 1 : 0.02);
    const ang = t * 0.05 + api.pointer.x * 0.4;
    camera.position.set(camAt.x + Math.sin(ang) * 36, camAt.y - 5 + api.pointer.y * 4, camAt.z + Math.cos(ang) * 36);
    camera.lookAt(camAt.x, camAt.y + 2, camAt.z);
  };
}
