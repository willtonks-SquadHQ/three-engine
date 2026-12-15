// Gable roof form over a simple box house: two roof planes, triangular gable ends, eaves and gable overhangs, fascia.
// Typical: 22.5 degree pitch, 450 eaves, 2.7 m walls (a guide only).
import * as THREE from 'three';
import { materials, box } from '../_lib/parts.js';

const P = { length: 10, width: 7, wall: 2.7, pitch: 22.5, eaves: 0.45, gableOverhang: 0.3, sheet: 0.04 };

export default function build({ palette }) {
  const m = materials(palette), g = new THREE.Group();
  const { length: L, width: W, wall: H } = P, tan = Math.tan(THREE.MathUtils.degToRad(P.pitch));
  const rise = (W / 2) * tan;
  g.add(box(L, H, W, m.cladding, 0, H / 2, 0));
  // gable triangles sit on the end walls
  const tri = new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(0, rise)]);
  const gable = new THREE.ExtrudeGeometry(tri, { depth: 0.12, bevelEnabled: false });
  [-1, 1].forEach((s) => {
    const e = new THREE.Mesh(gable, m.cladding);
    e.rotation.y = Math.PI / 2;
    e.position.set(s * (L / 2) - (s > 0 ? 0.12 : 0), H, 0);
    g.add(e);
  });
  // roof planes: run from the ridge out past the wall line by the eaves overhang
  const run = W / 2 + P.eaves, slope = run / Math.cos(Math.atan(tan));
  [-1, 1].forEach((s) => {
    const plane = box(L + 2 * P.gableOverhang, P.sheet, slope, m.sheet);
    plane.rotation.x = s * Math.atan(tan);
    plane.position.set(0, H + rise - (run / 2) * tan + P.sheet, s * (run / 2));
    g.add(plane);
    const fascia = box(L + 2 * P.gableOverhang, 0.19, 0.03, m.sheetGrey, 0, H - P.eaves * tan - 0.06, s * (W / 2 + P.eaves));
    g.add(fascia);
  });
  g.add(box(L + 2 * P.gableOverhang + 0.02, 0.06, 0.3, m.sheetGrey, 0, H + rise + 0.05, 0));   // ridge capping
  return g;
}
