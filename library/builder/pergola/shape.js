// Freestanding timber pergola: four posts on stirrups, doubled beams bolted each side, rafters at 600 with overhangs.
// Typical: 90 x 90 posts, 190 x 45 beams, 140 x 45 rafters (a guide only).
import * as THREE from 'three';
import { materials, box, spaced } from '../_lib/parts.js';

const P = { length: 4.2, width: 3.6, height: 2.4, post: 0.09, beam: [0.045, 0.19], rafter: [0.045, 0.14], rafterAt: 0.6, overhang: 0.35 };

export default function build({ palette }) {
  const m = materials(palette), g = new THREE.Group();
  const { length: L, width: W, height: H, post: p } = P, [bt, bd] = P.beam, [rt, rd] = P.rafter;
  [[0, 0], [L, 0], [0, W], [L, W]].forEach(([x, z]) => {
    g.add(box(p, H, p, m.timberDark, x, H / 2 + 0.08, z));
    g.add(box(p + 0.02, 0.08, p + 0.02, m.galv, x, 0.04, z));     // post stirrup
    g.add(box(0.3, 0.02, 0.3, m.concrete, x, 0.0, z));
  });
  // beams either side of the posts at the top, running the length with overhangs
  [0, W].forEach((z) => [-1, 1].forEach((s) => g.add(box(L + 2 * P.overhang, bd, bt, m.timber, L / 2, H + 0.08 - bd / 2, z + s * (p / 2 + bt / 2)))));
  spaced(-P.overhang + 0.2, L + P.overhang - 0.2, P.rafterAt).forEach((x) => g.add(box(rt, rd, W + 2 * P.overhang, m.timber, x, H + 0.08 + rd / 2, W / 2)));
  // knee braces at 45 degrees
  const brace = 0.6;
  [[0, 0, 1], [L, 0, -1], [0, W, 1], [L, W, -1]].forEach(([x, z, s]) => {
    const b = box(0.045, brace * Math.SQRT2, 0.09, m.timber, x + s * brace / 2, H + 0.08 - bd - brace / 2, z);
    b.rotation.z = -s * Math.PI / 4;
    g.add(b);
  });
  return g;
}
