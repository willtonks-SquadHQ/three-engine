// RingGeometry: nested arcs of different lengths over faint full rings, like a radial progress gauge.
import * as THREE from 'three';

export default function build({ palette }) {
  const group = new THREE.Group();
  const values = [0.85, 0.62, 0.4];
  const colours = [palette.accent, palette.accent2, palette.paper];
  values.forEach((v, i) => {
    const outer = 1 - i * 0.3, inner = outer - 0.2;
    const track = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 128, 1),
      new THREE.MeshStandardMaterial({ color: palette.metal, transparent: true, opacity: 0.18, side: THREE.DoubleSide }));
    // thetaStart at the top (PI/2), running clockwise means a negative length; start at the end instead and run forwards
    const len = v * Math.PI * 2;
    const arc = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 128, 1, Math.PI / 2 - len, len),
      new THREE.MeshStandardMaterial({ color: colours[i], side: THREE.DoubleSide, roughness: 0.4 }));
    arc.position.z = 0.005;
    group.add(track, arc);
  });
  group.position.y = 1.05;
  return { object: group, frame: (dt, t) => { group.rotation.y = Math.sin(t * 0.4) * 0.5; } };
}
