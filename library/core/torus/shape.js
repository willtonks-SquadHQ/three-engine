// TorusGeometry: interlocking rings, one with an open arc.
import * as THREE from 'three';

export default function build({ palette }) {
  const group = new THREE.Group();
  const metal = (c) => new THREE.MeshPhysicalMaterial({ color: c, metalness: 1, roughness: 0.25 });
  const a = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.12, 32, 128), metal(palette.accent));
  const b = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.12, 32, 128), metal(palette.metal));
  b.position.x = 0.8;
  b.rotation.y = Math.PI / 2;
  const c = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.12, 32, 128, Math.PI * 1.6), metal(palette.accent2));
  c.position.x = 1.6;
  group.add(a, b, c);
  return { object: group, frame: (dt) => { group.rotation.y += dt * 0.25; } };
}
