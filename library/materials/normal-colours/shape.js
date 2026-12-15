// MeshNormalMaterial on a smooth blob (an icosphere pushed out by layered sine waves) and its flat-shaded twin.
import * as THREE from 'three';

export default function build() {
  const g = new THREE.IcosahedronGeometry(0.8, 24);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 + 0.12 * Math.sin(v.x * 5) * Math.sin(v.y * 4) * Math.sin(v.z * 6);
    v.multiplyScalar(k);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  const smooth = new THREE.Mesh(g, new THREE.MeshNormalMaterial());
  smooth.position.x = -1;
  const flat = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 1), new THREE.MeshNormalMaterial({ flatShading: true }));
  flat.position.x = 1;
  const group = new THREE.Group();
  group.add(smooth, flat);
  return { object: group, frame: (dt) => { smooth.rotation.y += dt * 0.3; flat.rotation.y -= dt * 0.3; } };
}
