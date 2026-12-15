// A custom THREE.Curve (a helix) swept into a coil spring; the spring's height breathes in and out.
import * as THREE from 'three';

class Helix extends THREE.Curve {
  constructor(radius, height, turns) { super(); this.radius = radius; this.height = height; this.turns = turns; }
  getPoint(t, target = new THREE.Vector3()) {
    const a = t * Math.PI * 2 * this.turns;
    return target.set(Math.cos(a) * this.radius, t * this.height, Math.sin(a) * this.radius);
  }
}

export default function build({ palette }) {
  const spring = new THREE.Mesh(new THREE.TubeGeometry(new Helix(0.5, 2, 9), 900, 0.06, 12), new THREE.MeshPhysicalMaterial({ color: palette.metal, metalness: 1, roughness: 0.25 }));
  const capMat = new THREE.MeshStandardMaterial({ color: palette.accent, roughness: 0.4 });
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.12, 48), capMat);
  const bottom = top.clone();
  bottom.position.y = -0.06;
  const group = new THREE.Group();
  group.add(spring, top, bottom);
  const place = (k) => { spring.scale.y = k; top.position.y = 2 * k + 0.06; };
  place(1);
  return { object: group, frame: (dt, t) => place(0.82 + Math.sin(t * 1.4) * 0.18) };
}
