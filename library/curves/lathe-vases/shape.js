// Three LatheGeometry vases from three hand-drawn profiles, in glazed, matte and metallic finishes.
import * as THREE from 'three';

export default function build({ palette }) {
  const profiles = [
    [[0.01, 0], [0.4, 0.02], [0.55, 0.5], [0.35, 1.1], [0.18, 1.5], [0.26, 1.7]],
    [[0.01, 0], [0.3, 0.02], [0.32, 0.4], [0.5, 0.8], [0.46, 1.0], [0.2, 1.15], [0.22, 1.25]],
    [[0.01, 0], [0.22, 0.02], [0.28, 0.6], [0.22, 1.4], [0.14, 2.0], [0.22, 2.2]],
  ];
  const finishes = [
    new THREE.MeshPhysicalMaterial({ color: palette.accent2, roughness: 0.1, clearcoat: 1, side: THREE.DoubleSide }),
    new THREE.MeshStandardMaterial({ color: palette.paper, roughness: 0.95, side: THREE.DoubleSide }),
    new THREE.MeshPhysicalMaterial({ color: palette.accent, metalness: 1, roughness: 0.3, side: THREE.DoubleSide }),
  ];
  const group = new THREE.Group();
  profiles.forEach((pts, i) => {
    const line = new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(80);
    const vase = new THREE.Mesh(new THREE.LatheGeometry(line, 96), finishes[i]);
    vase.position.x = (i - 1) * 1.3;
    group.add(vase);
  });
  return group;
}
