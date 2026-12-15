// Howe truss: verticals at each panel point and diagonals sloping down towards the middle, nail plates at joints.
// Typical: 9 m span, 20 degree pitch, six panels, 90 x 35 chords (a guide only).
import * as THREE from 'three';
import { materials, box, stick2d } from '../_lib/parts.js';

const P = { span: 9, pitch: 20, panels: 6, overhang: 0.6, chord: 0.09, web: 0.07, thick: 0.035 };

export default function build({ palette }) {
  const m = materials(palette), g = new THREE.Group();
  const S = P.span, n = P.panels, tan = Math.tan(THREE.MathUtils.degToRad(P.pitch)), t = P.thick;
  const top = (x) => Math.min(x, S - x) * tan;
  g.add(stick2d(0, 0, S, 0, P.chord, t, m.timber));
  g.add(stick2d(-P.overhang, -P.overhang * tan, S / 2, top(S / 2), P.chord, t, m.timber));
  g.add(stick2d(S + P.overhang, -P.overhang * tan, S / 2, top(S / 2), P.chord, t, m.timber));
  for (let i = 1; i < n; i++) {
    const x = (S * i) / n;
    g.add(stick2d(x, 0, x, top(x), P.web, t * 0.98, m.timberDark));                 // vertical
    const inner = i < n / 2 ? (S * (i + 1)) / n : i > n / 2 ? (S * (i - 1)) / n : null;
    if (inner !== null) g.add(stick2d(x, top(x), inner, 0, P.web, t * 0.98, m.timberDark));   // diagonal towards the middle
    [[x, 0], [x, top(x)]].forEach(([a, b]) => [-1, 1].forEach((s) => g.add(box(0.18, 0.15, 0.002, m.galv, a, b, s * (t / 2 + 0.001)))));
  }
  return g;
}
