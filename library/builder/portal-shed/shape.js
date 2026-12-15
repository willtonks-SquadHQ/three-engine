// Steel portal-frame shed: columns and rafters in four frames, purlins and girts, roof sheets over one bay so the
// structure shows. Typical farm shed: 6 m span, 3 m bays, 3 m eaves, 11 degree pitch (a guide only).
import * as THREE from 'three';
import { materials, box, stick3d, spaced } from '../_lib/parts.js';

const P = { span: 6, bays: 3, bay: 3, eaves: 3, pitch: 11, member: [0.075, 0.2], purlinAt: 1.0, girtAt: 1.1, sheeted: 1 };

export default function build({ palette }) {
  const m = materials(palette), g = new THREE.Group();
  const { span: S, eaves: E } = P, tan = Math.tan(THREE.MathUtils.degToRad(P.pitch)), apex = E + (S / 2) * tan;
  const [mw, md] = P.member, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const frames = Array.from({ length: P.bays + 1 }, (_, i) => i * P.bay), L = P.bays * P.bay;
  frames.forEach((z) => {
    [0, S].forEach((x) => {
      g.add(box(md, E, mw, m.steel, x, E / 2, z));
      g.add(box(0.3, 0.012, 0.3, m.galv, x, 0.006, z));                 // base plate
      g.add(box(0.5, 0.06, 0.5, m.concrete, x, -0.03, z));               // pad
    });
    g.add(stick3d(V(0, E, z), V(S / 2, apex, z), mw, md, m.steel));
    g.add(stick3d(V(S, E, z), V(S / 2, apex, z), mw, md, m.steel));
    [0, S].forEach((x) => g.add(stick3d(V(x, E - 0.6, z), V(x + (x ? -0.6 : 0.6), E + 0.6 * tan - 0.02, z), 0.05, 0.12, m.steel)));   // haunch brace
  });
  // purlins up each slope and girts down each side, running the full length
  const slope = (S / 2) / Math.cos(Math.atan(tan));
  spaced(0.1, slope - 0.1, P.purlinAt).forEach((d) => {
    const run = d * Math.cos(Math.atan(tan)), y = E + run * tan + md / 2 + 0.05;
    [run, S - run].forEach((x) => g.add(stick3d(V(x, y, -0.15), V(x, y, L + 0.15), 0.06, 0.15, m.galv)));
  });
  spaced(0.5, E - 0.2, P.girtAt).forEach((y) => [0, S].forEach((x) => g.add(stick3d(V(x + (x ? 0.12 : -0.12), y, 0), V(x + (x ? 0.12 : -0.12), y, L), 0.05, 0.15, m.galv))));
  // sheets on the first bay
  const len = slope + 0.3;
  [-1, 1].forEach((s) => {
    const sheet = box(len, 0.02, P.bay * P.sheeted + 0.2, m.sheet, S / 2 + s * (-S / 4 - 0.07), (E + apex) / 2 + md / 2 + 0.14, P.bay * P.sheeted / 2);
    sheet.rotation.z = s * Math.atan(tan);
    g.add(sheet);
  });
  return g;
}
