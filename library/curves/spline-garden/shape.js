// A garden of 40 stems: seeded random CatmullRom curves swept into tubes, each tipped with a bud; they sway gently.
import * as THREE from 'three';

export default function build({ palette }) {
  let seed = 21;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const group = new THREE.Group();
  const stemMat = new THREE.MeshStandardMaterial({ color: palette.accent2, roughness: 0.6 });
  const budMats = [palette.accent, palette.paper, palette.glass].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 }));
  const stems = [];
  for (let i = 0; i < 40; i++) {
    const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 1.4, h = 0.8 + rand() * 1.4;
    const lean = new THREE.Vector3(rand() - 0.5, 0, rand() - 0.5).multiplyScalar(0.9);
    const base = new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r);
    const pts = [0, 0.33, 0.66, 1].map((k) => base.clone().add(new THREE.Vector3(lean.x * k * k, h * k, lean.z * k * k)));
    const curve = new THREE.CatmullRomCurve3(pts);
    const holder = new THREE.Group();
    holder.position.copy(base);
    const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.018 + rand() * 0.012, 6), stemMat);
    stem.position.sub(base);
    const bud = new THREE.Mesh(new THREE.SphereGeometry(0.05 + rand() * 0.06, 16, 12), budMats[i % 3]);
    bud.position.copy(pts[3]).sub(base);
    holder.add(stem, bud);
    group.add(holder);
    stems.push([holder, rand() * 6]);
  }
  return { object: group, frame: (dt, t) => stems.forEach(([h, p]) => { h.rotation.z = Math.sin(t * 0.8 + p) * 0.04; h.rotation.x = Math.cos(t * 0.6 + p) * 0.03; }) };
}
