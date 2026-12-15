// Timber wall frame with one window opening: plates, studs, noggings, jamb and jack studs, lintel, sill trimmer, cripples.
// Typical Australian sizes (a guide, not engineering): 90 x 45 studs at 450 centres, double top plate, 2.4 m wall.
import * as THREE from 'three';
import { materials, box, spaced } from '../_lib/parts.js';

const P = {
  length: 3.6, height: 2.4,           // overall, metres
  stud: { thick: 0.045, deep: 0.09 }, // 90 x 45
  centres: 0.45,
  opening: { x: 1.35, width: 1.2, sill: 0.9, head: 2.1 },
  lintel: 0.19,                       // 190 deep lintel over the opening
};

export default function build({ palette }) {
  const m = materials(palette), g = new THREE.Group();
  const { length: L, height: H, centres } = P, t = P.stud.thick, d = P.stud.deep;
  const o = P.opening, ox = o.x, ow = o.width;
  const add = (w, h, x, y, mat = m.timber) => g.add(box(w, h, d, mat, x, y, 0));

  add(L, t, L / 2, t / 2);                       // bottom plate
  add(L, t, L / 2, H - t / 2, m.timberDark);     // top plates
  add(L, t, L / 2, H - 1.5 * t);
  const studBot = t, studTop = H - 2 * t, studH = studTop - studBot;
  const inOpening = (x) => x > ox - 2 * t && x < ox + ow + 2 * t;
  const studs = spaced(t / 2, L - t / 2, centres).filter((x) => !inOpening(x));
  const full = [...studs, ox - 1.5 * t, ox + ow + 1.5 * t].sort((a, b) => a - b);
  full.forEach((x) => add(t, studH, x, studBot + studH / 2));
  // jack studs carry the lintel; the lintel spans past the opening onto them
  [ox - t / 2, ox + ow + t / 2].forEach((x) => add(t, o.head - studBot, x, studBot + (o.head - studBot) / 2, m.timberDark));
  add(ow + 2 * t, P.lintel, ox + ow / 2, o.head + P.lintel / 2, m.hardwood);
  add(ow, t, ox + ow / 2, o.sill - t / 2, m.timberDark);
  // cripples under the sill and over the lintel, kept on the same centres
  spaced(ox + t / 2, ox + ow - t / 2, centres).forEach((x) => {
    add(t, o.sill - t - studBot, x, studBot + (o.sill - t - studBot) / 2);
    const top = o.head + P.lintel, h = studTop - top;
    if (h > 0.03) add(t, h, x, top + h / 2);
  });
  // noggings between studs at mid height, staggered so each can be nailed through the stud
  for (let i = 0; i < full.length - 1; i++) {
    const a = full[i] + t / 2, b = full[i + 1] - t / 2, mid = (a + b) / 2;
    if (b - a < 0.05 || (mid > ox - t && mid < ox + ow + t)) continue;
    add(b - a, t, mid, 1.2 + (i % 2 ? t / 2 : -t / 2), m.timberDark);
  }
  return g;
}
