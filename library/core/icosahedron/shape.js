// IcosahedronGeometry at detail 0, 1, 2 and 5: from a gem to a near-perfect sphere.
import * as THREE from 'three';

export default function build({ palette }) {
  const group = new THREE.Group();
  [0, 1, 2, 5].forEach((detail, i) => {
    const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, detail),
      new THREE.MeshStandardMaterial({ color: palette.accent2, roughness: 0.35, flatShading: true }));
    mesh.position.set((i - 1.5) * 1.1, 0.45, 0);
    group.add(mesh);
  });
  return group;
}
