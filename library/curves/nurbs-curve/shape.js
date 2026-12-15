// NURBSCurve of degree 3 through a zig-zag control polygon; one control point weighted 5 times as heavy.
import * as THREE from 'three';
import { NURBSCurve } from 'three/addons/curves/NURBSCurve.js';

export default function build({ palette }) {
  const raw = [[-2, 0, 0, 1], [-1.4, 1.4, 0.4, 1], [-0.5, -0.4, -0.3, 1], [0.3, 1.5, 0.2, 5], [1.1, -0.3, 0.5, 1], [1.7, 1.1, -0.2, 1], [2.2, 0.2, 0, 1]];
  const points = raw.map(([x, y, z, w]) => new THREE.Vector4(x, y, z, w));
  const degree = 3, n = points.length;
  const knots = [];
  for (let i = 0; i <= degree; i++) knots.push(0);
  for (let i = 1; i < n - degree; i++) knots.push(i / (n - degree));
  for (let i = 0; i <= degree; i++) knots.push(1);
  const curve = new NURBSCurve(degree, knots, points);
  const group = new THREE.Group();
  group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 300, 0.04, 12), new THREE.MeshStandardMaterial({ color: palette.accent, roughness: 0.3 })));
  const poly = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points.map((p) => new THREE.Vector3(p.x, p.y, p.z))), new THREE.LineDashedMaterial({ color: palette.paper, dashSize: 0.08, gapSize: 0.06 }));
  poly.computeLineDistances();
  group.add(poly);
  points.forEach((p) => {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.05 * Math.sqrt(p.w), 16, 12), new THREE.MeshStandardMaterial({ color: palette.accent2 }));
    dot.position.set(p.x, p.y, p.z);
    group.add(dot);
  });
  return group;
}
