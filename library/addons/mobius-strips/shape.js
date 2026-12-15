// ParametricFunctions.mobius and mobius3d side by side.
import * as THREE from 'three';
import { ParametricGeometry } from 'three/addons/geometries/ParametricGeometry.js';
import { mobius, mobius3d } from 'three/addons/geometries/ParametricFunctions.js';

export default function build({ palette }) {
  const group = new THREE.Group();
  const flat = new THREE.Mesh(new ParametricGeometry(mobius, 160, 16), new THREE.MeshStandardMaterial({ color: palette.accent, roughness: 0.35, side: THREE.DoubleSide }));
  flat.position.x = -1.6;
  const thick = new THREE.Mesh(new ParametricGeometry(mobius3d, 160, 32), new THREE.MeshStandardMaterial({ color: palette.accent2, roughness: 0.3, side: THREE.DoubleSide }));
  thick.position.x = 1.6;
  group.add(flat, thick);
  return { object: group, frame: (dt) => { flat.rotation.y += dt * 0.4; thick.rotation.y -= dt * 0.4; } };
}
