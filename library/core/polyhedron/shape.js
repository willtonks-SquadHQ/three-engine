// PolyhedronGeometry from hand-written vertices and triangle indices: a triangular bipyramid.
import * as THREE from 'three';

export default function build({ palette }) {
  const s = Math.sqrt(3) / 2;
  const vertices = [0, 1.4, 0, 0, -1.4, 0, 1, 0, 0, -0.5, 0, s, -0.5, 0, -s];
  const indices = [0, 2, 4, 0, 4, 3, 0, 3, 2, 1, 4, 2, 1, 3, 4, 1, 2, 3];
  const geometry = new THREE.PolyhedronGeometry(vertices, indices, 1.1, 0);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: palette.accent, roughness: 0.3, flatShading: true }));
  mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry), new THREE.LineBasicMaterial({ color: palette.paper })));
  return { object: mesh, frame: (dt) => { mesh.rotation.y += dt * 0.35; } };
}
