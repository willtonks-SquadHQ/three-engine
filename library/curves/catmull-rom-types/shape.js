// The same six points through the three CatmullRomCurve3 types, stacked, with the points marked.
import * as THREE from 'three';

export default function build({ palette }) {
  const pts = [[-2, 0, 0], [-1.2, 0, 0.9], [-0.9, 0, 0.95], [0, 0, -0.8], [1.2, 0, 0.6], [2, 0, 0]];
  const group = new THREE.Group();
  const types = [['catmullrom', palette.accent], ['centripetal', palette.accent2], ['chordal', palette.paper]];
  types.forEach(([type, colour], row) => {
    const points = pts.map(([x, , z]) => new THREE.Vector3(x, row * 0.9, z));
    const curve = new THREE.CatmullRomCurve3(points, false, type, 0.5);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 300, 0.06, 12), new THREE.MeshStandardMaterial({ color: colour, roughness: 0.35 })));
    points.forEach((p) => {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), new THREE.MeshStandardMaterial({ color: palette.metal, roughness: 0.3, metalness: 0.6 }));
      dot.position.copy(p);
      group.add(dot);
    });
  });
  return group;
}
