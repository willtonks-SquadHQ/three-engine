// Gyroscope: nested rings that each turn on their own axis round a glowing core, lit by the studio environment.
// Made here (15 Dec 2026). Shows: nested groups as gimbals, physical materials, one shared environment map.
import * as THREE from 'three';
import { studioEnvironment } from '../../kit/kit.js';
import { redraw } from '../_lib/fx.js';

export default function build(api) {
  const { scene, camera, renderer, palette, still } = api;
  scene.background = palette.stage;
  studioEnvironment(renderer).then((env) => { scene.environment = env; if (still) redraw(api); });   // the one reduced-motion frame was drawn before the light arrived
  camera.position.set(0, 0.9, 9.4);
  camera.lookAt(0, -0.45, 0);

  const metal = new THREE.MeshPhysicalMaterial({ color: palette.metal, metalness: 1, roughness: 0.22 });
  const brass = new THREE.MeshPhysicalMaterial({ color: palette.accent, metalness: 1, roughness: 0.3 });
  const rings = [];
  let parent = scene;
  [2.4, 1.95, 1.5, 1.05].forEach((radius, i) => {
    const gimbal = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.06 + i * 0.01, 24, 160), i % 2 ? brass : metal);
    gimbal.add(ring);
    // two small pivots where each ring hangs in the one outside it
    [-1, 1].forEach((side) => {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 16), metal);
      pin.rotation.z = Math.PI / 2;
      pin.position.x = side * radius;
      gimbal.add(pin);
    });
    parent.add(gimbal);
    rings.push({ gimbal, axis: i % 2 ? 'x' : 'y', speed: 0.25 + i * 0.18 });
    parent = gimbal;
  });
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 4),
    new THREE.MeshPhysicalMaterial({ color: palette.glass, emissive: palette.accent2, emissiveIntensity: 0.6, roughness: 0.1, transmission: 0.6, thickness: 0.6 }));
  parent.add(core);
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 0.25, 64), metal);
  stand.position.y = -2.86;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.42, 16), metal);
  post.position.y = -2.54;   // reaches from the stand up to the outer ring
  scene.add(stand, post);

  rings.forEach((r, i) => { r.gimbal.rotation[r.axis] = i * 0.7; });
  return (dt, t) => {
    if (still) return;
    rings.forEach((r) => { r.gimbal.rotation[r.axis] += dt * r.speed; });
    core.rotation.y = t * 0.6;
    camera.position.x = Math.sin(t * 0.1) * 1.5 + api.pointer.x * 0.6;
    camera.lookAt(0, -0.45, 0);
  };
}
