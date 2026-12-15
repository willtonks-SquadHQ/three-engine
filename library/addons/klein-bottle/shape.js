// ParametricGeometry with ParametricFunctions.klein: a Klein bottle, double-sided so both faces show.
import * as THREE from 'three';
import { ParametricGeometry } from 'three/addons/geometries/ParametricGeometry.js';
import { klein } from 'three/addons/geometries/ParametricFunctions.js';

export default function build({ palette }) {
  const geometry = new ParametricGeometry(klein, 160, 64);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial({ color: palette.glass, roughness: 0.15, metalness: 0.1, side: THREE.DoubleSide, clearcoat: 1, iridescence: 0.6 }));
  mesh.rotation.x = -Math.PI / 2.4;
  return { object: mesh, frame: (dt) => { mesh.rotation.z += dt * 0.25; } };
}
