// Skillion roof: one plane falling from a high wall to a low wall, with raked side walls and a highlight window strip.
// Typical: 5 to 10 degree pitch, 600 overhang on the high side (a guide only).
import * as THREE from 'three';
import { materials, box } from '../_lib/parts.js';

const P = { length: 9, width: 6, low: 2.7, pitch: 8, overhang: 0.6, sheet: 0.04 };

export default function build({ palette }) {
  const m = materials(palette), g = new THREE.Group();
  const { length: L, width: W, low } = P, tan = Math.tan(THREE.MathUtils.degToRad(P.pitch)), high = low + W * tan;
  // side walls: a raked outline extruded through the wall thickness
  const side = new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(W / 2, high), new THREE.Vector2(-W / 2, low)]);   // rotating by +90 degrees about y sends +x to -z, the high side
  const sideGeo = new THREE.ExtrudeGeometry(side, { depth: 0.15, bevelEnabled: false });
  [-1, 1].forEach((s) => {
    const w = new THREE.Mesh(sideGeo, m.cladding);
    w.rotation.y = Math.PI / 2;
    w.position.set(s * L / 2 - (s > 0 ? 0.15 : 0), 0, 0);
    g.add(w);
  });
  g.add(box(L - 0.3, low, 0.15, m.cladding, 0, low / 2, W / 2 - 0.075));            // low wall
  g.add(box(L - 0.3, high - 0.6, 0.15, m.cladding, 0, (high - 0.6) / 2, -W / 2 + 0.075));
  g.add(box(L - 0.3, 0.5, 0.06, m.glass, 0, high - 0.33, -W / 2 + 0.075));           // highlight windows under the high side
  const run = W + P.overhang * 2, len = run / Math.cos(Math.atan(tan));
  const roof = box(L + 0.6, P.sheet, len, m.sheet);
  roof.rotation.x = Math.atan(tan);
  roof.position.set(0, (low + high) / 2 + P.sheet, 0);
  g.add(roof);
  return g;
}
