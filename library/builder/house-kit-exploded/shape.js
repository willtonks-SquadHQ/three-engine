// A small house as a kit of parts, pulled apart in layers: slab, wall frames, trusses, roof sheets. The layers breathe
// apart and back together slowly. Simplified members, real proportions (8 x 6 m, 2.4 m walls, 22.5 degree roof).
import * as THREE from 'three';
import { materials, box, stick2d, spaced } from '../_lib/parts.js';

const P = { length: 8, width: 6, wall: 2.4, pitch: 22.5, gap: 1.4, studAt: 0.6, trussAt: 0.9 };

export default function build({ palette }) {
  const m = materials(palette), g = new THREE.Group();
  const { length: L, width: W, wall: H } = P, tan = Math.tan(THREE.MathUtils.degToRad(P.pitch)), rise = (W / 2) * tan;
  const layers = [];
  const slab = new THREE.Group();
  slab.add(box(L + 0.2, 0.25, W + 0.2, m.concrete, L / 2, -0.125, W / 2));
  layers.push(slab);

  const frames = new THREE.Group();
  const wallLine = (x1, z1, x2, z2) => {
    const len = Math.hypot(x2 - x1, z2 - z1), holder = new THREE.Group();
    holder.position.set(x1, 0, z1);
    holder.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    holder.add(box(len, 0.045, 0.09, m.timber, len / 2, 0.0225, 0), box(len, 0.09, 0.09, m.timberDark, len / 2, H - 0.045, 0));
    spaced(0.0225, len - 0.0225, P.studAt).forEach((x) => holder.add(box(0.045, H - 0.135, 0.09, m.timber, x, (H - 0.135) / 2 + 0.045, 0)));
    frames.add(holder);
  };
  wallLine(0, 0, L, 0); wallLine(L, 0, L, W); wallLine(L, W, 0, W); wallLine(0, W, 0, 0);
  layers.push(frames);

  const trusses = new THREE.Group();
  spaced(0, L, P.trussAt).forEach((x) => {
    const t = new THREE.Group();
    t.add(stick2d(0, 0, W, 0, 0.09, 0.035, m.timber), stick2d(-0.45, -0.45 * tan, W / 2, rise, 0.09, 0.035, m.timber), stick2d(W + 0.45, -0.45 * tan, W / 2, rise, 0.09, 0.035, m.timber));
    t.add(stick2d(W / 3, 0, W / 4, rise / 2, 0.07, 0.034, m.timberDark), stick2d(W / 3, 0, W / 2, rise, 0.07, 0.034, m.timberDark), stick2d(2 * W / 3, 0, W / 2, rise, 0.07, 0.034, m.timberDark), stick2d(2 * W / 3, 0, 3 * W / 4, rise / 2, 0.07, 0.034, m.timberDark));
    t.rotation.y = -Math.PI / 2;
    t.position.set(x, 0, 0);
    trusses.add(t);
  });
  layers.push(trusses);

  const roof = new THREE.Group();
  const run = W / 2 + 0.45, slope = run / Math.cos(Math.atan(tan));
  [-1, 1].forEach((s) => {
    const plane = box(L + 0.6, 0.03, slope, m.sheet, L / 2, rise - (run / 2) * tan + 0.06, W / 2 + s * run / 2);
    plane.rotation.x = s * Math.atan(tan);
    roof.add(plane);
  });
  layers.push(roof);

  const bases = [0, 0, H, H + 0.09];
  layers.forEach((layer, i) => g.add(layer));
  const place = (k) => layers.forEach((layer, i) => { layer.position.y = bases[i] + i * P.gap * k; });
  place(1);
  return { object: g, frame: (dt, t) => place(0.65 + 0.35 * Math.cos(t * 0.5)) };
}
