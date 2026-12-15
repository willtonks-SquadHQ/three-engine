// CylinderGeometry: a straight column, a tapered one, an open-ended pipe and a half cylinder (thetaLength = PI).
import * as THREE from 'three';

export default function build({ palette }) {
  const group = new THREE.Group();
  const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, metalness: 0.1, side: THREE.DoubleSide });
  const items = [
    new THREE.CylinderGeometry(0.35, 0.35, 1.4, 48),
    new THREE.CylinderGeometry(0.2, 0.45, 1.4, 48),
    new THREE.CylinderGeometry(0.4, 0.4, 1.4, 48, 1, true),
    new THREE.CylinderGeometry(0.4, 0.4, 1.4, 48, 1, false, 0, Math.PI),
  ];
  const colours = [palette.paper, palette.accent, palette.metal, palette.accent2];
  items.forEach((g, i) => {
    const mesh = new THREE.Mesh(g, mat(colours[i]));
    mesh.position.set((i - 1.5) * 1.1, 0.7, 0);
    group.add(mesh);
  });
  return group;
}
