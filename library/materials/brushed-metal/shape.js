// Two turned-metal knobs: plain metal on the left, anisotropy 1 on the right (highlights stretch round the knob).
import * as THREE from 'three';

export default function build({ palette }) {
  const profile = [[0, 0], [0.62, 0], [0.66, 0.05], [0.66, 0.35], [0.55, 0.42], [0.5, 0.6], [0.3, 0.62], [0, 0.62]].map(([x, y]) => new THREE.Vector2(x, y));
  const geometry = new THREE.LatheGeometry(profile, 96);
  // LatheGeometry's u runs round the knob, so anisotropy along u makes rings of highlight
  const group = new THREE.Group();
  [0, 1].forEach((k) => {
    const material = new THREE.MeshPhysicalMaterial({ color: palette.metal, metalness: 1, roughness: 0.35, anisotropy: k, anisotropyRotation: Math.PI / 2 });
    const knob = new THREE.Mesh(geometry, material);
    knob.position.x = (k - 0.5) * 1.6;
    group.add(knob);
  });
  return { object: group, frame: (dt) => group.children.forEach((c) => { c.rotation.y += dt * 0.4; }) };
}
