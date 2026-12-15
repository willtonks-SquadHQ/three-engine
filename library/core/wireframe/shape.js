// WireframeGeometry over a torus knot: every triangle edge as a line, with a faint solid inside for depth.
import * as THREE from 'three';

export default function build({ palette }) {
  const geometry = new THREE.TorusKnotGeometry(0.9, 0.3, 120, 16);
  const lines = new THREE.LineSegments(new THREE.WireframeGeometry(geometry), new THREE.LineBasicMaterial({ color: palette.accent, transparent: true, opacity: 0.85 }));
  const inner = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: palette.ink, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  inner.add(lines);
  return { object: inner, frame: (dt) => { inner.rotation.y += dt * 0.2; } };
}
