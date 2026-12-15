// A cushion (a sphere squashed and pinched with a little vertex work) in velvet: dark base, bright sheen at the edges.
import * as THREE from 'three';

export default function build({ palette }) {
  const g = new THREE.SphereGeometry(1, 128, 64);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const flat = Math.pow(Math.max(Math.abs(v.x), Math.abs(v.z)), 6);     // pull towards a square outline
    v.x *= 1.15 + flat * 0.1; v.z *= 1.15 + flat * 0.1;
    v.y *= 0.6 * (1 - flat * 0.75);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  const base = palette.accent2.clone().multiplyScalar(0.25);
  const mesh = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: base, roughness: 0.9, sheen: 1, sheenColor: palette.accent2, sheenRoughness: 0.35 }));
  mesh.position.y = 0.6;
  mesh.rotation.y = 0.5;
  return mesh;
}
