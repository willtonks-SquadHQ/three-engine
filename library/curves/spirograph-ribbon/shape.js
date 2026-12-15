// A hypotrochoid curve, lifted a little into 3D, laid out as a twisting ribbon built vertex by vertex.
import * as THREE from 'three';

// A flat ribbon along a curve: two rows of vertices either side of the curve, using its Frenet frames.
function ribbon(THREE, curve, segments, width, closed, twist = 0) {
  const frames = curve.computeFrenetFrames(segments, closed);
  const pos = [], uv = [], index = [];
  const side = new THREE.Vector3();
  for (let i = 0; i <= segments; i++) {
    const u = i / segments, p = curve.getPointAt(u);
    const a = twist * u;
    side.copy(frames.normals[i]).multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[i], Math.sin(a)).multiplyScalar(width / 2);
    pos.push(p.x - side.x, p.y - side.y, p.z - side.z, p.x + side.x, p.y + side.y, p.z + side.z);
    uv.push(u, 0, u, 1);
    if (i < segments) { const k = i * 2; index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

class Hypotrochoid extends THREE.Curve {
  getPoint(t, target = new THREE.Vector3()) {
    const R = 5, r = 3, d = 4, a = t * Math.PI * 2 * 3;
    const x = (R - r) * Math.cos(a) + d * Math.cos(((R - r) / r) * a);
    const y = (R - r) * Math.sin(a) - d * Math.sin(((R - r) / r) * a);
    return target.set(x * 0.25, Math.sin(a * 2) * 0.12, y * 0.25);
  }
}

export default function build({ palette }) {
  const g = ribbon(THREE, new Hypotrochoid(), 1500, 0.2, true, Math.PI * 2);
  const mesh = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: palette.accent, side: THREE.DoubleSide, roughness: 0.3, iridescence: 0.5, sheen: 0.5, sheenColor: palette.accent2 }));
  return { object: mesh, frame: (dt) => { mesh.rotation.y += dt * 0.15; } };
}
