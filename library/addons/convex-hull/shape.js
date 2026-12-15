// ConvexGeometry: the convex hull of 60 scattered points, see-through so the points inside show.
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';

export default function build({ palette }) {
  let seed = 11;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;
  const points = [];
  for (let i = 0; i < 60; i++) points.push(new THREE.Vector3(rand() * 2.2, rand() * 1.6, rand() * 1.6));
  const hull = new THREE.Mesh(new ConvexGeometry(points),
    new THREE.MeshPhysicalMaterial({ color: palette.glass, roughness: 0.1, transparent: true, opacity: 0.35, flatShading: true, side: THREE.DoubleSide, depthWrite: false }));
  hull.add(new THREE.LineSegments(new THREE.EdgesGeometry(hull.geometry), new THREE.LineBasicMaterial({ color: palette.glass })));
  const dots = new THREE.Points(new THREE.BufferGeometry().setFromPoints(points), new THREE.PointsMaterial({ color: palette.accent, size: 0.07 }));
  hull.add(dots);
  return { object: hull, frame: (dt) => { hull.rotation.y += dt * 0.25; } };
}
