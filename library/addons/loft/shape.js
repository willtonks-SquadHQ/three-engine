// LoftGeometry: 40 sections that blend from a square to a circle and twist as they rise.
import * as THREE from 'three';
import { LoftGeometry } from 'three/addons/geometries/LoftGeometry.js';

export default function build({ palette }) {
  const ring = 64, levels = 40, sections = [];
  for (let j = 0; j <= levels; j++) {
    const k = j / levels, twist = k * Math.PI * 0.75, size = 0.7 - k * 0.25, section = [];
    for (let i = 0; i < ring; i++) {
      const a = (i / ring) * Math.PI * 2;
      // a square's edge at this angle, blended towards a circle as the tower rises
      const square = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
      const r = size * THREE.MathUtils.lerp(square * 0.8, 1, k);
      section.push(new THREE.Vector3(Math.cos(a + twist) * r, k * 3.2, Math.sin(a + twist) * r));
    }
    sections.push(section);
  }
  const mesh = new THREE.Mesh(new LoftGeometry(sections, { closed: true, capStart: true, capEnd: true }),
    new THREE.MeshPhysicalMaterial({ color: palette.paper, roughness: 0.25, metalness: 0.1, clearcoat: 0.6, side: THREE.DoubleSide }));
  return mesh;
}
