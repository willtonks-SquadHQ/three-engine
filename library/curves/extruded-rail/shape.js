// An I-beam profile swept along a 3D curve with ExtrudeGeometry's extrudePath option.
import * as THREE from 'three';

export default function build({ palette }) {
  const w = 0.3, h = 0.36, flange = 0.06, web = 0.05;
  const beam = new THREE.Shape([
    [-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, -h / 2 + flange], [web / 2, -h / 2 + flange], [web / 2, h / 2 - flange],
    [w / 2, h / 2 - flange], [w / 2, h / 2], [-w / 2, h / 2], [-w / 2, h / 2 - flange], [-web / 2, h / 2 - flange],
    [-web / 2, -h / 2 + flange], [-w / 2, -h / 2 + flange],
  ].map(([x, y]) => new THREE.Vector2(x, y)));
  const path = new THREE.CatmullRomCurve3([[-2.2, 0.2, 0], [-1, 0.2, 0.8], [0.6, 0.6, -0.6], [2.2, 0.9, 0.2]].map((p) => new THREE.Vector3(...p)));
  const g = new THREE.ExtrudeGeometry(beam, { steps: 200, bevelEnabled: false, extrudePath: path });
  return new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: palette.metal, metalness: 0.9, roughness: 0.35 }));
}
