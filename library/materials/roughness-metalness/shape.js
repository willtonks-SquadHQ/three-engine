// A 5 x 4 grid of spheres: roughness 0 to 1 across, metalness 0 to 1 up.
import * as THREE from 'three';

export default function build({ palette }) {
  const group = new THREE.Group();
  const shape = new THREE.SphereGeometry(0.28, 48, 24);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 5; col++) {
      const ball = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ color: palette.accent2, roughness: col / 4, metalness: row / 3 }));
      ball.position.set((col - 2) * 0.7, 0.3 + row * 0.7, 0);
      group.add(ball);
    }
  }
  return group;
}
