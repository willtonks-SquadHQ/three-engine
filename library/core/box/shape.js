// BoxGeometry: a box with one material group per face (+x, -x, +y, -y, +z, -z), so each face can wear its own material.
import * as THREE from 'three';

export default function build({ palette }) {
  const shades = [palette.accent, palette.accent2, palette.paper, palette.ink, palette.metal, palette.glass];
  const materials = shades.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45 }));
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), materials);
  mesh.rotation.set(0.15, 0.6, 0);
  return { object: mesh, frame: (dt) => { mesh.rotation.y += dt * 0.25; } };
}
