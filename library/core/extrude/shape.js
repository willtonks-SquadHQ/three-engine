// ExtrudeGeometry: a star with a round hole, pushed out with a soft bevel.
import * as THREE from 'three';

export default function build({ palette }) {
  const star = new THREE.Shape();
  const points = 5, outer = 1, inner = 0.45;
  for (let i = 0; i <= points * 2; i++) {
    const r = i % 2 ? inner : outer, a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    if (i === 0) star.moveTo(Math.cos(a) * r, Math.sin(a) * r); else star.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const hole = new THREE.Path();
  hole.absarc(0, 0, 0.22, 0, Math.PI * 2, true);
  star.holes.push(hole);
  const geometry = new THREE.ExtrudeGeometry(star, { depth: 0.35, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 6, curveSegments: 24 });
  geometry.center();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial({ color: palette.accent, roughness: 0.3, clearcoat: 0.8 }));
  mesh.position.y = 1;
  return { object: mesh, frame: (dt) => { mesh.rotation.y += dt * 0.4; } };
}
