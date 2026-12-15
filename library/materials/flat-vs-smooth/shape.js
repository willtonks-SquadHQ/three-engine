// One low-poly sphere geometry, shaded flat (left) and smooth (right).
import * as THREE from 'three';

export default function build({ palette }) {
  const shape = new THREE.SphereGeometry(0.7, 12, 8);
  const group = new THREE.Group();
  [true, false].forEach((flat, i) => {
    const mesh = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ color: palette.paper, roughness: 0.4, flatShading: flat }));
    mesh.position.set((i - 0.5) * 1.8, 0.7, 0);
    group.add(mesh);
  });
  return { object: group, frame: (dt) => group.children.forEach((c) => { c.rotation.y += dt * 0.3; }) };
}
