// Timber deck: concrete pads, stumps, doubled bearers, joists at 450 centres and boards laid over part of it so the
// framing shows. Typical: bearers at 1.8 m, 140 x 45 joists, 90 x 19 boards with 5 mm gaps (a guide only).
import * as THREE from 'three';
import { materials, box, spaced } from '../_lib/parts.js';

const P = { length: 4.8, width: 3.6, height: 0.6, bearerAt: 1.8, stumpAt: 1.6, joistAt: 0.45, joist: [0.045, 0.14], bearer: [0.09, 0.14], board: [0.09, 0.019], gap: 0.005, boarded: 0.62 };

export default function build({ palette }) {
  const m = materials(palette), g = new THREE.Group();
  const { length: L, width: W, height: H } = P;
  const jd = P.joist[1], bd = P.bearer[1], bt = P.board[1];
  const bearerTop = H - bt - jd, stumpTop = bearerTop - bd;
  const bearersZ = spaced(0, W, P.bearerAt), stumpsX = spaced(0.1, L - 0.1, P.stumpAt);
  bearersZ.forEach((z) => {
    g.add(box(L, bd, P.bearer[0], m.treated, L / 2, bearerTop - bd / 2, z));
    stumpsX.forEach((x) => {
      g.add(box(0.09, stumpTop + 0.05, 0.09, m.treated, x, (stumpTop - 0.05) / 2 + 0.05 / 2, z));
      g.add(box(0.35, 0.1, 0.35, m.concrete, x, -0.03, z));
    });
  });
  spaced(P.joist[0] / 2, L - P.joist[0] / 2, P.joistAt).forEach((x) => g.add(box(P.joist[0], jd, W + 0.1, m.treated, x, bearerTop + jd / 2, W / 2)));
  // boards across the joists, only over the first part of the deck
  const step = P.board[0] + P.gap;
  for (let z = -0.04 + P.board[0] / 2; z < W * P.boarded; z += step) g.add(box(L + 0.05, bt, P.board[0], m.hardwood, L / 2, H - bt / 2, z));
  return g;
}
