// MarchingCubes: eight metaballs drifting in a box; the surface is rebuilt every frame.
import * as THREE from 'three';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';

export default function build({ palette }) {
  const material = new THREE.MeshPhysicalMaterial({ color: palette.accent, roughness: 0.15, clearcoat: 1, metalness: 0.05 });
  const blobs = new MarchingCubes(64, material, false, false, 60000);
  blobs.isolation = 80;
  blobs.scale.setScalar(1.3);
  const group = new THREE.Group();
  group.add(blobs);
  // an invisible box so the viewer frames the full space the blobs move in
  const bounds = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), new THREE.MeshBasicMaterial({ visible: false }));
  group.add(bounds);
  function place(t) {
    blobs.reset();
    for (let i = 0; i < 8; i++) {
      const a = t * (0.3 + i * 0.07) + i * 1.7;
      blobs.addBall(0.5 + Math.sin(a) * 0.24, 0.5 + Math.cos(a * 1.3) * 0.24, 0.5 + Math.sin(a * 0.7 + i) * 0.24, 0.7, 12);
    }
    blobs.update();
  }
  place(1.5);
  return { object: group, frame: (dt, t) => place(t + 1.5) };
}
