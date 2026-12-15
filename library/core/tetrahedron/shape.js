// TetrahedronGeometry repeated in a three-level Sierpinski pyramid with one InstancedMesh (one draw call).
import * as THREE from 'three';

export default function build({ palette }) {
  const base = new THREE.TetrahedronGeometry(1);
  // TetrahedronGeometry's corners point along (1,1,1), (-1,-1,1), (-1,1,-1) and (1,-1,-1), pushed out to the radius
  const corners = [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]].map((c) => new THREE.Vector3(...c).normalize());
  const spots = [];
  (function split(centre, scale, depth) {
    if (depth === 0) { spots.push([centre, scale]); return; }
    corners.forEach((c) => split(centre.clone().add(c.clone().multiplyScalar(scale / 2)), scale / 2, depth - 1));
  })(new THREE.Vector3(), 1, 3);
  const mesh = new THREE.InstancedMesh(base, new THREE.MeshStandardMaterial({ color: palette.accent, roughness: 0.4, flatShading: true }), spots.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion();
  spots.forEach(([c, s], i) => { m.compose(c, q, new THREE.Vector3(s, s, s)); mesh.setMatrixAt(i, m); });
  // turn the whole pyramid so one corner points straight up
  const group = new THREE.Group();
  group.add(mesh);
  mesh.quaternion.setFromUnitVectors(corners[0].clone(), new THREE.Vector3(0, 1, 0));
  return { object: group, frame: (dt) => { group.rotation.y += dt * 0.2; } };
}
