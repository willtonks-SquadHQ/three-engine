// Site set-out: profiles (hurdles) set back from each corner, string lines stretched across them to cross at the
// building corners, corner pegs, and the two diagonals strung to check the set-out is square. Fictitious 12 x 9 m house.
import * as THREE from 'three';
import { materials, box, tube } from '../_lib/parts.js';

const P = { length: 12, width: 9, back: 1.5, profile: 1.2, height: 0.6, peg: 0.05 };

export default function build({ palette }) {
  const m = materials(palette), g = new THREE.Group();
  const { length: L, width: W, back: b, height: h } = P, V = (x, y, z) => new THREE.Vector3(x, y, z);
  g.add(box(L + 4.5, 0.06, W + 4.5, new THREE.MeshStandardMaterial({ color: 0x6f7f4f, roughness: 1 }), L / 2, -0.03, W / 2));   // cleared pad
  g.add(box(L + 0.4, 0.004, W + 0.4, m.ground, L / 2, 0.003, W / 2));
  const profile = (x, z, alongX) => {
    const half = P.profile / 2;
    const ends = alongX ? [[x - half, z], [x + half, z]] : [[x, z - half], [x, z + half]];
    ends.forEach(([px, pz]) => g.add(box(P.peg, h + 0.25, P.peg, m.timberDark, px, (h + 0.25) / 2 - 0.25 + 0.06, pz)));
    g.add(box(alongX ? P.profile + 0.1 : 0.02, 0.09, alongX ? 0.02 : P.profile + 0.1, m.timber, x, h - 0.04, z));
  };
  // a pair of profiles beyond each corner, one on each line
  [[0, 0, -1, -1], [L, 0, 1, -1], [L, W, 1, 1], [0, W, -1, 1]].forEach(([x, z, sx, sz]) => {
    profile(x + sx * b, z, false);
    profile(x, z + sz * b, true);
    g.add(box(P.peg, 0.2, P.peg, m.timber, x, 0.1, z));                    // corner peg
    g.add(box(0.012, 0.012, 0.012, m.galv, x, 0.205, z));                  // nail in the peg top
  });
  const y = h + 0.01, r = 0.012;   // string drawn thicker than life so it reads on screen
  [0, W].forEach((z) => g.add(tube(V(-b, y, z), V(L + b, y, z), r, m.string, 6)));
  [0, L].forEach((x) => g.add(tube(V(x, y, -b), V(x, y, W + b), r, m.string, 6)));
  const diag = new THREE.MeshStandardMaterial({ color: palette.accent2, roughness: 0.6 });
  g.add(tube(V(0, 0.21, 0), V(L, 0.21, W), r, diag, 6), tube(V(L, 0.21, 0), V(0, 0.21, W), r, diag, 6));
  return g;
}
