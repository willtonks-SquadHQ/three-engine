// Glass blobs: metaballs from MarchingCubes in a clear physical glass, drifting and merging in front of bold coloured
// bars so the refraction has something to bend. Lit only by the studio environment. Made here (15 Dec 2026).
import * as THREE from 'three';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { studioEnvironment } from '../../kit/kit.js';
import { redraw } from '../_lib/fx.js';

const BALLS = 9;

export default function build(api) {
  const { scene, camera, renderer, palette, still } = api;
  scene.background = new THREE.Color(0xece6dc);
  camera.position.set(0, 0.4, 9);
  camera.lookAt(0, 0, 0);
  studioEnvironment(renderer).then((env) => { scene.environment = env; if (still) redraw(api); });

  // backdrop: tall rounded bars in the page colours, plus a floor, for the glass to bend
  const cols = [palette.accent, palette.ink, palette.accent2, 0xf2c14e, palette.accent, 0x2d6a8f, palette.accent2];
  const bar = new RoundedBoxGeometry(0.9, 9, 0.3, 4, 0.12);
  cols.forEach((col, i) => {
    const m = new THREE.Mesh(bar, new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 }));
    m.position.set((i - 3) * 1.25, 0, -3.5);
    m.rotation.z = 0.18;
    scene.add(m);
  });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, transmission: 1, thickness: 1.5, ior: 1.45, dispersion: 2, iridescence: 0.25, envMapIntensity: 1.2 });
  const blobs = new MarchingCubes(56, glass, false, false, 90000);
  blobs.scale.setScalar(3.1);
  blobs.isolation = 70;
  scene.add(blobs);

  const shape = (t) => {
    blobs.reset();
    const strength = 1.25 / ((Math.sqrt(BALLS) - 1) / 4 + 1);
    for (let i = 0; i < BALLS; i++) {
      const s = 0.24 + 0.06 * Math.cos(i * 1.7);
      const x = Math.sin(i * 1.3 + t * (0.31 + 0.07 * i)) * s * 0.9 + 0.5;
      const y = Math.cos(i * 2.1 + t * (0.27 + 0.05 * i)) * s * 0.75 + 0.5;
      const z = Math.sin(i * 0.7 + t * (0.22 + 0.04 * i)) * s * 0.5 + 0.5;
      blobs.addBall(x, y, z, strength, 12);
    }
    blobs.update();
  };
  return (dt, t) => {
    const time = still ? 6 : t + 6;
    shape(time);
    blobs.rotation.y = time * 0.08;
    camera.position.x = api.pointer.x * 0.8;
    camera.position.y = 0.4 + api.pointer.y * 0.5;
    camera.lookAt(0, 0, 0);
  };
}
