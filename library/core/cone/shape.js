// ConeGeometry: radialSegments decides the look: 3 and 4 give pyramids, 64 a smooth cone.
import * as THREE from 'three';

export default function build({ palette }) {
  const group = new THREE.Group();
  [[3, palette.accent], [4, palette.paper], [6, palette.accent2], [64, palette.metal]].forEach(([n, c], i) => {
    const mesh = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.1, n),
      new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, flatShading: n < 10 }));
    mesh.position.set((i - 1.5) * 1.0, 0.55, 0);
    group.add(mesh);
  });
  return group;
}
