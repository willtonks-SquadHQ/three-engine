// NURBSSurface: a 4 x 4 control net with uneven heights and weights, drawn as a smooth sheet plus its net.
import * as THREE from 'three';
import { NURBSSurface } from 'three/addons/curves/NURBSSurface.js';
import { ParametricGeometry } from 'three/addons/geometries/ParametricGeometry.js';

export default function build({ palette }) {
  const heights = [[0, 0.4, 0.2, 0], [0.3, 1.4, 0.9, 0.2], [0.1, 0.8, 1.6, 0.4], [0, 0.2, 0.5, 0.1]];
  const net = heights.map((row, i) => row.map((h, j) => new THREE.Vector4((i - 1.5) * 1.1, h, (j - 1.5) * 1.1, j === 2 && i === 1 ? 3 : 1)));
  const knots = [0, 0, 0, 0, 1, 1, 1, 1];
  const surface = new NURBSSurface(3, 3, knots, knots, net);
  const sheet = new THREE.Mesh(new ParametricGeometry((u, v, target) => surface.getPoint(u, v, target), 64, 64),
    new THREE.MeshPhysicalMaterial({ color: palette.accent, roughness: 0.3, side: THREE.DoubleSide, clearcoat: 0.5 }));
  const group = new THREE.Group();
  group.add(sheet);
  const lines = [];
  net.forEach((row, i) => row.forEach((p, j) => {
    if (i < 3) lines.push(p.x, p.y, p.z, net[i + 1][j].x, net[i + 1][j].y, net[i + 1][j].z);
    if (j < 3) lines.push(p.x, p.y, p.z, row[j + 1].x, row[j + 1].y, row[j + 1].z);
  }));
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  group.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: palette.accent2 })));
  const dots = new THREE.Points(new THREE.BufferGeometry().setFromPoints(net.flat().map((p) => new THREE.Vector3(p.x, p.y, p.z))), new THREE.PointsMaterial({ color: palette.accent2, size: 0.12 }));
  group.add(dots);
  return group;
}
