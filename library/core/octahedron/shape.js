// OctahedronGeometry: a cluster of stretched octahedra reads as a crystal growth.
import * as THREE from 'three';

export default function build({ palette }) {
  const group = new THREE.Group();
  const material = new THREE.MeshPhysicalMaterial({ color: palette.glass, roughness: 0.05, transmission: 0.7, thickness: 0.8, flatShading: true });
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 9; i++) {
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.25 + rand() * 0.2), material);
    crystal.scale.y = 2 + rand() * 1.5;
    crystal.rotation.set((rand() - 0.5) * 1.1, rand() * Math.PI, (rand() - 0.5) * 1.1);
    crystal.position.set((rand() - 0.5) * 0.6, 0.3, (rand() - 0.5) * 0.6);
    group.add(crystal);
  }
  group.add(new THREE.Mesh(new THREE.DodecahedronGeometry(0.5, 0), new THREE.MeshStandardMaterial({ color: palette.ink, roughness: 0.9, flatShading: true })));
  return group;
}
