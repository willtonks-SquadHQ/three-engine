// CapsuleGeometry: three capsules of different lengths standing in a row, like pills or bollards.
import * as THREE from 'three';

export default function build({ palette }) {
  const group = new THREE.Group();
  [[0.3, 0.4, palette.accent], [0.3, 1.0, palette.paper], [0.3, 1.6, palette.accent2]].forEach(([r, h, c], i) => {
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(r, h, 8, 32, 1),
      new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.3, clearcoat: 0.6 }));
    mesh.position.set((i - 1) * 0.9, r + h / 2, 0);
    group.add(mesh);
  });
  return group;
}
