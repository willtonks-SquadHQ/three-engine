// Sleeper retaining wall: steel H posts in concrete footings, sleepers slid between the flanges, drainage gravel and
// soil behind. Typical: 200 x 75 sleepers, posts at 2.4 m centres, 800 mm retained (a guide only; walls over about
// 1 m usually need engineering and a permit).
import * as THREE from 'three';
import { materials, box } from '../_lib/parts.js';

const P = { bays: 3, bay: 2.4, sleeper: [0.2, 0.075], courses: 4, post: { flange: 0.1, depth: 0.1, t: 0.008 }, embed: 0.9, footing: 0.3, seed: 5 };

export default function build({ palette }) {
  const m = materials(palette), g = new THREE.Group();
  const L = P.bays * P.bay, H = P.courses * P.sleeper[0], f = P.post.flange, d = P.post.depth, t = P.post.t;
  for (let i = 0; i <= P.bays; i++) {
    const x = i * P.bay, top = H + 0.02, bot = -P.embed, h = top - bot;
    g.add(box(t, h, d, m.steel, x, bot + h / 2, 0));                              // web
    [-1, 1].forEach((s) => g.add(box(f, h, t, m.steel, x, bot + h / 2, s * (d / 2 - t / 2))));   // flanges
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(P.footing / 2, P.footing / 2, P.embed, 24), m.concrete);
    foot.position.set(x, -P.embed / 2 - 0.02, 0);
    g.add(foot);
  }
  for (let c = 0; c < P.courses; c++) for (let b = 0; b < P.bays; b++) {
    g.add(box(P.bay - t - 0.004, P.sleeper[0] - 0.004, P.sleeper[1], m.timberDark, b * P.bay + P.bay / 2, c * P.sleeper[0] + P.sleeper[0] / 2, 0));
  }
  // gravel behind the wall, then the retained soil, cut back at one end to show the layers
  let seed = P.seed;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const stones = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.025, 0), new THREE.MeshStandardMaterial({ color: 0x8d8a85, roughness: 1 }), 900);
  const o = new THREE.Object3D();
  for (let i = 0; i < 900; i++) {
    o.position.set(rnd() * (L - 0.4) + 0.2, rnd() * (H - 0.05), -0.08 - rnd() * 0.25);
    o.rotation.set(rnd() * 3, rnd() * 3, 0);
    o.scale.setScalar(0.6 + rnd() * 0.8);
    o.updateMatrix();
    stones.setMatrixAt(i, o.matrix);
  }
  g.add(stones);
  // soil: retained behind the wall and natural ground under it, both cut back at the near end to show the footing
  const cut = 1.2, soil = new THREE.MeshStandardMaterial({ color: 0x7a6248, roughness: 1 });
  g.add(box(L - cut, H, 1.4, soil, cut + (L - cut) / 2, H / 2, -0.33 - 0.7));
  g.add(box(L - cut + 0.3, P.embed + 0.1, 2.4, soil, cut + (L - cut + 0.3) / 2, -(P.embed + 0.1) / 2, -0.6));
  g.add(box(L + 0.3, 0.03, 0.8, new THREE.MeshStandardMaterial({ color: 0x6f7f4f, roughness: 1 }), L / 2, 0.015, 0.45));   // grass in front
  return g;
}
