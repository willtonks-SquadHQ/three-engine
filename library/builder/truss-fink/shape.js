// Fink roof truss: top and bottom chords with the W of webs, steel nail plates at every joint, eaves overhang.
// Typical: 7.2 m span, 22.5 degree pitch, 90 x 35 chords, 70 x 35 webs (a guide only; trusses are engineered per job).
import * as THREE from 'three';
import { materials, box, stick2d } from '../_lib/parts.js';

const P = { span: 7.2, pitch: 22.5, overhang: 0.6, chord: 0.09, web: 0.07, thick: 0.035 };

export default function build({ palette }) {
  const m = materials(palette), g = new THREE.Group();
  const S = P.span, tan = Math.tan(THREE.MathUtils.degToRad(P.pitch)), h = (S / 2) * tan, t = P.thick;
  const ox = -P.overhang, oy = -P.overhang * tan;
  g.add(stick2d(0, 0, S, 0, P.chord, t, m.timber));                         // bottom chord
  g.add(stick2d(ox, oy, S / 2, h, P.chord, t, m.timber));                   // top chords run out to the eaves
  g.add(stick2d(S - ox, oy, S / 2, h, P.chord, t, m.timber));
  const webs = [[S / 3, 0, S / 4, h / 2], [S / 3, 0, S / 2, h], [2 * S / 3, 0, S / 2, h], [2 * S / 3, 0, 3 * S / 4, h / 2]];
  webs.forEach(([a, b, c, d]) => g.add(stick2d(a, b, c, d, P.web, t * 0.98, m.timberDark)));
  const joints = [[0, 0], [S, 0], [S / 2, h], [S / 3, 0], [2 * S / 3, 0], [S / 4, h / 2], [3 * S / 4, h / 2]];
  joints.forEach(([x, y]) => [-1, 1].forEach((side) => g.add(box(0.2, 0.16, 0.002, m.galv, x, y, side * (t / 2 + 0.001)))));
  return g;
}
