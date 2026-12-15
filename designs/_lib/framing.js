// Framing pieces shared by the builder designs: a Fink truss and the slope maths for battens and sheets.
// Simplified members at typical sizes (a guide only, not engineering).
import * as THREE from 'three';
import { stick2d } from '../../library/builder/_lib/parts.js';

// A Fink truss in its own x-y plane: bearing at x = 0, span along +x, bottom chord centre at y = 0.
export function finkTruss(m, span, pitch, overhang = 0.45) {
  const t = new THREE.Group(), tan = Math.tan(pitch), rise = (span / 2) * tan;
  t.add(stick2d(0, 0, span, 0, 0.09, 0.035, m.timber));
  t.add(stick2d(-overhang, -overhang * tan, span / 2, rise, 0.09, 0.035, m.timber));
  t.add(stick2d(span + overhang, -overhang * tan, span / 2, rise, 0.09, 0.035, m.timber));
  [[span / 3, span / 4, rise / 2], [span / 3, span / 2, rise], [2 * span / 3, span / 2, rise], [2 * span / 3, 3 * span / 4, rise / 2]]
    .forEach(([x, x2, y2]) => t.add(stick2d(x, 0, x2, y2, 0.07, 0.034, m.timberDark)));
  t.traverse((o) => { o.castShadow = true; });
  return t;
}

// Points on one roof slope (side = +1 or -1 across z), measured up the slope from the eaves (u = 0) to the ridge (u = 1).
// top = height of the wall plates, half = half the span, overhang = eaves overhang past the wall line.
export function slopePoint(u, side, top, half, pitch, overhang, lift = 0) {
  const tan = Math.tan(pitch);
  const z0 = side * (half + overhang), y0 = top - overhang * tan;
  const y1 = top + half * tan;
  return new THREE.Vector3(0, y0 + (y1 - y0) * u + lift / Math.cos(pitch), z0 * (1 - u));
}
