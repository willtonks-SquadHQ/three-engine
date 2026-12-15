// LatheGeometry: a goblet profile spun three quarters of the way round, so the cut shows the profile.
import * as THREE from 'three';

export default function build({ palette }) {
  const profile = [[0, 0], [0.55, 0], [0.58, 0.04], [0.12, 0.12], [0.08, 0.5], [0.1, 0.9], [0.55, 1.15], [0.7, 1.6], [0.66, 1.62], [0.5, 1.2], [0.06, 0.96]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const spline = new THREE.SplineCurve(profile).getPoints(120);
  const geometry = new THREE.LatheGeometry(spline, 96, 0, Math.PI * 1.5);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial({ color: palette.paper, roughness: 0.25, side: THREE.DoubleSide, clearcoat: 1 }));
  return { object: mesh, frame: (dt) => { mesh.rotation.y += dt * 0.3; } };
}
