// EdgesGeometry over solid shapes: crisp outlines where faces meet at a sharp angle (thresholdAngle, default 1 degree).
import * as THREE from 'three';

export default function build({ palette }) {
  const group = new THREE.Group();
  const shapes = [new THREE.BoxGeometry(1, 1, 1), new THREE.CylinderGeometry(0.5, 0.5, 1, 12), new THREE.OctahedronGeometry(0.62)];
  shapes.forEach((g, i) => {
    const solid = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: palette.ink, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
    solid.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 15), new THREE.LineBasicMaterial({ color: palette.accent })));
    solid.position.set((i - 1) * 1.4, 0.62, 0);
    group.add(solid);
  });
  return group;
}
