// SphereGeometry: a full sphere, a dome (thetaLength = PI/2) and a sphere with a wedge cut out (phiLength).
import * as THREE from 'three';

export default function build({ palette }) {
  const group = new THREE.Group();
  const m = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, side: THREE.DoubleSide });
  const full = new THREE.Mesh(new THREE.SphereGeometry(0.5, 64, 32), m(palette.accent));
  full.position.set(-1.25, 0.5, 0);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.55, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), m(palette.paper));
  const cut = new THREE.Mesh(new THREE.SphereGeometry(0.5, 64, 32, 0, Math.PI * 1.5), m(palette.accent2));
  cut.position.set(1.25, 0.5, 0);
  group.add(full, dome, cut);
  return group;
}
