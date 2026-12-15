// BoxLineGeometry: a gridded room with a few solid blocks standing inside it.
import * as THREE from 'three';
import { BoxLineGeometry } from 'three/addons/geometries/BoxLineGeometry.js';

export default function build({ palette }) {
  const group = new THREE.Group();
  const room = new THREE.LineSegments(new BoxLineGeometry(4, 2.4, 3, 8, 5, 6), new THREE.LineBasicMaterial({ color: palette.accent2, transparent: true, opacity: 0.7 }));
  room.position.y = 1.2;
  group.add(room);
  [[-0.9, 0.4, -0.4, 0.8], [0.6, 0.3, 0.5, 0.6], [1.2, 0.55, -0.7, 1.1]].forEach(([x, h, z, w], i) => {
    const block = new THREE.Mesh(new THREE.BoxGeometry(w, h * 2, w * 0.8), new THREE.MeshStandardMaterial({ color: i === 1 ? palette.accent : palette.paper, roughness: 0.6 }));
    block.position.set(x, h, z);
    group.add(block);
  });
  return group;
}
