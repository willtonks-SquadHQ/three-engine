// RoundedBoxGeometry: a stack of soft-cornered blocks, like wooden toys.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export default function build({ palette }) {
  const group = new THREE.Group();
  const colours = [palette.accent, palette.paper, palette.accent2, palette.metal, palette.accent];
  const sizes = [[1.4, 0.5, 1.0], [1.1, 0.45, 0.8], [0.85, 0.4, 0.6], [0.6, 0.35, 0.45], [0.38, 0.38, 0.38]];
  let y = 0;
  sizes.forEach(([w, h, d], i) => {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 6, Math.min(h, d) * 0.22),
      new THREE.MeshStandardMaterial({ color: colours[i], roughness: 0.55 }));
    mesh.position.y = y + h / 2;
    mesh.rotation.y = i * 0.25;
    y += h;
    group.add(mesh);
  });
  return group;
}
