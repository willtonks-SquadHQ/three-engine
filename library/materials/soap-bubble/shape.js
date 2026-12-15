// Clear bubbles with thin-film iridescence, bobbing gently.
import * as THREE from 'three';

export default function build({ palette }) {
  const material = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0, roughness: 0, transmission: 1, thickness: 0.02, ior: 1.33,
    iridescence: 1, iridescenceIOR: 1.33, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 620,
  });
  const group = new THREE.Group();
  const bubbles = [[0, 0, 0, 0.8], [1.05, 0.5, -0.3, 0.45], [-0.95, 0.65, 0.2, 0.35], [0.5, -0.75, 0.4, 0.3]].map(([x, y, z, r], i) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 32), material);
    b.position.set(x, y, z);
    b.userData.y = y; b.userData.phase = i * 1.3;
    group.add(b);
    return b;
  });
  return { object: group, frame: (dt, t) => bubbles.forEach((b) => { b.position.y = b.userData.y + Math.sin(t + b.userData.phase) * 0.06; }) };
}
