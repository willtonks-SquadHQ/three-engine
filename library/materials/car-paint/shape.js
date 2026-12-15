// A soft car-body-like shape in metallic paint with a mirror clearcoat on top.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export default function build({ palette }) {
  const paint = new THREE.MeshPhysicalMaterial({ color: palette.accent, metalness: 0.7, roughness: 0.45, clearcoat: 1, clearcoatRoughness: 0.03 });
  const group = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.55, 1.2, 8, 0.25), paint);
  body.position.y = 0.45;
  const cabin = new THREE.Mesh(new RoundedBoxGeometry(1.4, 0.5, 1.0, 8, 0.22), paint);
  cabin.position.set(-0.15, 0.85, 0);
  const tyre = new THREE.MeshStandardMaterial({ color: palette.ink, roughness: 0.9 });
  const hub = new THREE.MeshPhysicalMaterial({ color: palette.metal, metalness: 1, roughness: 0.2 });
  group.add(body, cabin);
  [[-0.85, 0.6], [0.85, 0.6], [-0.85, -0.6], [0.85, -0.6]].forEach(([x, z]) => {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.1, 16, 32), tyre);
    wheel.add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 24).rotateX(Math.PI / 2), hub));
    wheel.position.set(x, 0.3, z);
    group.add(wheel);
  });
  return { object: group, frame: (dt) => { group.rotation.y += dt * 0.25; } };
}
