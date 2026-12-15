// DodecahedronGeometry: twelve flat pentagons, with its edges drawn over it so the faces read clearly.
import * as THREE from 'three';

export default function build({ palette }) {
  const geometry = new THREE.DodecahedronGeometry(1, 0);
  const solid = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: palette.accent2, roughness: 0.35, flatShading: true }));
  solid.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry), new THREE.LineBasicMaterial({ color: palette.paper })));
  return { object: solid, frame: (dt, t) => { solid.rotation.y += dt * 0.3; solid.rotation.x = Math.sin(t * 0.4) * 0.3; } };
}
