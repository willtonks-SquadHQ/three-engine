// Brass orrery: a clockwork model of a planetary system. Each planet rides its own arm off a central column, turning
// at a rate that follows Kepler's third law (period grows with radius to the power 1.5). The sun glows through a
// bloom tuned so only it blooms. Made here (15 Dec 2026); the planets are fictitious.
import * as THREE from 'three';
import { studioEnvironment } from '../../kit/kit.js';
import { addBloom, redraw } from '../_lib/fx.js';

const PLANETS = [   // radius of orbit, size, colour, arm height, ring, moon
  { r: 1.5, s: 0.13, c: 0xb9a48a, h: 0.55 },
  { r: 2.2, s: 0.2, c: 0xe0b46c, h: 0.75 },
  { r: 3.0, s: 0.22, c: 0x3f86c6, h: 0.95, moon: true },
  { r: 3.8, s: 0.17, c: 0xc0583a, h: 1.1 },
  { r: 5.0, s: 0.42, c: 0xd8b48a, h: 1.35, ring: true },
  { r: 6.1, s: 0.3, c: 0x7fb5c9, h: 1.55 },
];

export default function build(api) {
  const { scene, camera, renderer, still } = api;
  scene.background = new THREE.Color(0x0d0f14);
  camera.far = 200;
  studioEnvironment(renderer).then((env) => { scene.environment = env; if (still) redraw(api); });
  scene.environmentIntensity = 0.7;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a25a, metalness: 1, roughness: 0.28 });
  const darkBrass = new THREE.MeshStandardMaterial({ color: 0x8a6a35, metalness: 1, roughness: 0.4 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x3b2418, roughness: 0.55 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.5, 0.5, 96), wood);
  base.position.y = -0.25;
  base.receiveShadow = true;
  scene.add(base);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(7.0, 0.05, 12, 160), brass);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.02;
  scene.add(ring);
  // engraved orbit circles on the base
  PLANETS.forEach((p) => {
    const line = new THREE.Mesh(new THREE.RingGeometry(p.r - 0.012, p.r + 0.012, 160), new THREE.MeshBasicMaterial({ color: 0x6b5232 }));
    line.rotation.x = -Math.PI / 2;
    line.position.y = 0.005;
    scene.add(line);
  });
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 2.3, 32), brass);
  column.position.y = 1.15;
  column.castShadow = true;
  scene.add(column);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.6, 48, 24), new THREE.MeshStandardMaterial({ color: 0xffc46b, emissive: 0xffa53a, emissiveIntensity: 2.2 }));
  sun.position.y = 2.6;
  scene.add(sun);
  const sunLight = new THREE.PointLight(0xffc27a, 30, 0, 1.6);
  sunLight.position.copy(sun.position);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.radius = 4;
  scene.add(sunLight);

  const arms = PLANETS.map((p, i) => {
    const arm = new THREE.Group();
    arm.position.y = p.h;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 24), darkBrass);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, p.r, 12), brass);
    rod.rotation.z = Math.PI / 2;
    rod.position.x = p.r / 2;
    const up = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.35, 12), brass);
    up.position.set(p.r, 0.175, 0);
    const planet = new THREE.Mesh(new THREE.SphereGeometry(p.s, 40, 20), new THREE.MeshStandardMaterial({ color: p.c, roughness: 0.55, metalness: 0.1 }));
    planet.position.set(p.r, 0.35 + p.s, 0);
    [collar, rod, up, planet].forEach((m) => { m.castShadow = true; arm.add(m); });
    if (p.ring) {
      const band = new THREE.Mesh(new THREE.RingGeometry(p.s * 1.4, p.s * 2.2, 96), new THREE.MeshStandardMaterial({ color: 0xe8d2a8, side: THREE.DoubleSide, roughness: 0.6, transparent: true, opacity: 0.85 }));
      band.rotation.x = -Math.PI / 2 + 0.45;
      band.position.copy(planet.position);
      arm.add(band);
    }
    let moonArm = null;
    if (p.moon) {
      moonArm = new THREE.Group();
      moonArm.position.copy(planet.position);
      const moon = new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 10), new THREE.MeshStandardMaterial({ color: 0xcfcac0 }));
      moon.position.x = 0.42;
      const moonRod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 8), brass);
      moonRod.rotation.z = Math.PI / 2;
      moonRod.position.x = 0.21;
      moonArm.add(moon, moonRod);
      arm.add(moonArm);
    }
    scene.add(arm);
    return { arm, moonArm, speed: 0.9 / Math.pow(p.r / 1.5, 1.5), start: i * 1.9 };
  });

  addBloom(api, 0.5, 0.25, 0.98);
  return (dt, t) => {
    const time = still ? 8 : t + 8;
    arms.forEach((a) => { a.arm.rotation.y = a.start + time * a.speed * 0.6; if (a.moonArm) a.moonArm.rotation.y = time * 2.2; });
    sun.rotation.y = time * 0.2;
    const ang = 0.5 + time * 0.04 + api.pointer.x * 0.3;
    camera.position.set(Math.sin(ang) * 16.5, 9 + api.pointer.y * 1.5, Math.cos(ang) * 16.5);
    camera.lookAt(0, 0.6, 0);
  };
}
