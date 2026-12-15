// Torus knot: three.js's built-in TorusKnotGeometry (p, q decide how it winds), in a glossy physical material.
import * as THREE from 'three';

export default function build({ palette }) {
  const geometry = new THREE.TorusKnotGeometry(1, 0.32, 320, 48, 2, 3);
  const material = new THREE.MeshPhysicalMaterial({ color: palette.accent, roughness: 0.25, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.15 });
  const mesh = new THREE.Mesh(geometry, material);
  return { object: mesh, frame: (dt) => { mesh.rotation.y += dt * 0.2; } };
}
