// CircleGeometry: a full disc and pie slices (thetaStart, thetaLength) standing like a little chart.
import * as THREE from 'three';

export default function build({ palette }) {
  const group = new THREE.Group();
  const parts = [0.34, 0.26, 0.22, 0.18];
  const colours = [palette.accent, palette.accent2, palette.paper, palette.metal];
  let start = 0;
  parts.forEach((p, i) => {
    const len = p * Math.PI * 2;
    const slice = new THREE.Mesh(new THREE.CircleGeometry(1, 64, start, len),
      new THREE.MeshStandardMaterial({ color: colours[i], side: THREE.DoubleSide, roughness: 0.5 }));
    const mid = start + len / 2;
    slice.position.set(Math.cos(mid) * 0.08, Math.sin(mid) * 0.08, i * 0.02);   // pull each slice out a touch
    group.add(slice);
    start += len;
  });
  group.position.y = 1;
  return { object: group, frame: (dt) => { group.rotation.y += dt * 0.3; } };
}
