// One tube-and-fitting scaffold bay, two lifts: standards on base plates and sole boards, ledgers, transoms, a face
// brace, planked decks with toe boards, and guardrails. Typical: 2.4 m bay, 1.3 m wide, 2 m lifts, 48.3 mm tube.
import * as THREE from 'three';
import { materials, box, tube } from '../_lib/parts.js';

const P = { length: 2.4, width: 1.3, lift: 2.0, lifts: 2, r: 0.024, plank: [0.225, 0.038], rail: [1.0, 0.5] };

export default function build({ palette }) {
  const m = materials(palette), g = new THREE.Group();
  const { length: L, width: W, lift, lifts, r } = P, H = lift * lifts + P.rail[0] + 0.1, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const corners = [[0, 0], [L, 0], [0, W], [L, W]];
  corners.forEach(([x, z]) => {
    g.add(tube(V(x, 0.05, z), V(x, H, z), r, m.galv));
    g.add(box(0.15, 0.01, 0.15, m.steel, x, 0.045, z));
  });
  [0, W].forEach((z) => g.add(box(L + 0.6, 0.04, 0.225, m.timber, L / 2, 0.02, z)));   // sole boards
  for (let k = 1; k <= lifts; k++) {
    const y = k * lift;
    [0, W].forEach((z) => g.add(tube(V(-0.1, y, z), V(L + 0.1, y, z), r, m.galv)));              // ledgers
    [0, L].forEach((x) => g.add(tube(V(x, y, -0.15), V(x, y, W + 0.15), r, m.galv)));             // transoms
    const n = Math.floor((W - 0.05) / (P.plank[0] + 0.005));
    for (let i = 0; i < n; i++) g.add(box(L + 0.3, P.plank[1], P.plank[0], m.timber, L / 2, y + r + P.plank[1] / 2, 0.05 + P.plank[0] / 2 + i * (P.plank[0] + 0.005)));
    [-0.01, W + 0.01].forEach((z) => g.add(box(L + 0.3, 0.15, 0.025, m.timberDark, L / 2, y + r + 0.075 + P.plank[1], z)));   // toe boards
    P.rail.forEach((h) => [0, W].forEach((z) => g.add(tube(V(-0.1, y + h, z), V(L + 0.1, y + h, z), r, m.string))));          // guardrails
  }
  g.add(tube(V(0, 0.2, -0.06), V(L, lift * lifts - 0.1, -0.06), r, m.galv));   // face brace
  return g;
}
