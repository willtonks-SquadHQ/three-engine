// One sphere in each of five material types, in a row with the same colour.
import * as THREE from 'three';

export default function build({ palette }) {
  const c = palette.accent;
  const materials = [
    new THREE.MeshBasicMaterial({ color: c }),
    new THREE.MeshLambertMaterial({ color: c }),
    new THREE.MeshPhongMaterial({ color: c, shininess: 80, specular: 0x444444 }),
    new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: 0.1 }),
    new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.35, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 }),
  ];
  const group = new THREE.Group();
  const shape = new THREE.SphereGeometry(0.42, 64, 32);
  materials.forEach((m, i) => {
    const ball = new THREE.Mesh(shape, m);
    ball.position.set((i - 2) * 1.0, 0.42, 0);
    group.add(ball);
  });
  return group;
}
