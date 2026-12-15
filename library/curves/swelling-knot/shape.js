// TubeGeometry along a (3, 5) torus-knot curve, its radius varied ring by ring after it is built.
import * as THREE from 'three';

class TorusKnotCurve extends THREE.Curve {
  getPoint(t, target = new THREE.Vector3()) {
    const p = 3, q = 5, a = t * Math.PI * 2, r = 1 + 0.4 * Math.cos(q * a);
    return target.set(r * Math.cos(p * a), 0.4 * Math.sin(q * a), r * Math.sin(p * a));
  }
}

export default function build({ palette }) {
  const curve = new TorusKnotCurve();
  const tubular = 600, radial = 20;
  const g = new THREE.TubeGeometry(curve, tubular, 0.12, radial, true);
  const pos = g.attributes.position, centre = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= tubular; i++) {
    curve.getPointAt(i / tubular, centre);
    const scale = 0.45 + 0.85 * (0.5 + 0.5 * Math.sin((i / tubular) * Math.PI * 2 * 6));
    for (let j = 0; j <= radial; j++) {
      const k = i * (radial + 1) + j;
      v.fromBufferAttribute(pos, k).sub(centre).multiplyScalar(scale).add(centre);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: palette.accent, roughness: 0.2, clearcoat: 1, sheen: 0.4 }));
  return { object: mesh, frame: (dt) => { mesh.rotation.y += dt * 0.2; } };
}
