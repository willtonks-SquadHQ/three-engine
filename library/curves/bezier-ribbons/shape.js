// CubicBezierCurve3 ribbons arching out from one point like a fountain, with control points and handles drawn.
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

export default function build({ palette }) {
  const group = new THREE.Group();
  const colours = [palette.accent, palette.accent2, palette.paper, palette.glass, palette.metal];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;                       // five ribbons arching out like a fountain
    const out = (r, y) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    const start = new THREE.Vector3(0, 0, 0);
    const c1 = out(0.1, 2.4);
    const c2 = out(1.6, 2.2);
    const end = out(1.9, 0.3);
    const curve = new THREE.CubicBezierCurve3(start, c1, c2, end);
    group.add(new THREE.Mesh(ribbon(THREE, curve, 160, 0.26, false, Math.PI * 0.5), new THREE.MeshStandardMaterial({ color: colours[i], side: THREE.DoubleSide, roughness: 0.4 })));
    if (i === 4) {
      const handles = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([start, c1, c2, end]), new THREE.LineDashedMaterial({ color: palette.ink, dashSize: 0.06, gapSize: 0.04 }));
      handles.computeLineDistances();
      group.add(handles);
      [c1, c2].forEach((p) => { const dot = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ color: palette.ink })); dot.position.copy(p); group.add(dot); });
    }
  }
  return { object: group, frame: (dt) => { group.rotation.y += dt * 0.2; } };
}
