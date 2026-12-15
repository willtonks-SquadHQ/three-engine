// Crystal cluster: hexagonal prisms with pointed tips, grown out of a rock base in a fan, glassy with a coloured core.
// Each crystal is a LatheGeometry with six sides, so the faces stay flat and catch the studio light.
import * as THREE from 'three';

const P = { count: 26, seed: 21, base: 1.1 };

export default function build({ palette, still }) {
  let s = P.seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const g = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({ color: palette.accent2, roughness: 0.08, transmission: 0.85, thickness: 0.6, ior: 1.55, iridescence: 0.6, iridescenceIOR: 1.3, flatShading: true });
  const core = new THREE.MeshStandardMaterial({ color: palette.accent, emissive: palette.accent, emissiveIntensity: 0.35, roughness: 0.4, flatShading: true });
  const rock = new THREE.MeshStandardMaterial({ color: 0x4a4744, roughness: 1, flatShading: true });
  const base = new THREE.Mesh(new THREE.IcosahedronGeometry(P.base, 1), rock);
  base.scale.set(1.3, 0.55, 1.1);
  g.add(base);
  const crystal = (h, r) => new THREE.LatheGeometry([new THREE.Vector2(0, -0.2), new THREE.Vector2(r, 0), new THREE.Vector2(r, h), new THREE.Vector2(0, h + r * 1.8)], 6);
  for (let i = 0; i < P.count; i++) {
    const h = 0.6 + rnd() ** 2 * 2.6, r = 0.08 + rnd() * 0.16 + h * 0.04;
    const outer = new THREE.Mesh(crystal(h, r), glass);
    const inner = new THREE.Mesh(crystal(h * 0.85, r * 0.45), core);
    const holder = new THREE.Group();
    holder.add(outer, inner);
    const a = rnd() * Math.PI * 2, tilt = rnd() ** 1.5 * 1.1;
    holder.position.set(Math.cos(a) * rnd() * 0.6, 0.3, Math.sin(a) * rnd() * 0.5);
    holder.rotation.set(Math.sin(a) * tilt, rnd() * 3, -Math.cos(a) * tilt);
    g.add(holder);
  }
  return { object: g, frame: (dt, t) => { if (!still) g.rotation.y = t * 0.15; } };
}
