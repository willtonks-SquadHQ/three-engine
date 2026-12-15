// Straight timber stair worked out from rise and going: cut stringers, open treads with a small nosing.
// Typical: 175 mm rise, 250 mm going, 900 mm wide (NCC rise and going limits apply; a guide only).
import * as THREE from 'three';
import { materials, box } from '../_lib/parts.js';

const P = { totalRise: 2.45, rise: 0.175, going: 0.25, width: 0.9, stringer: { deep: 0.24, thick: 0.045 }, tread: 0.035, nosing: 0.025 };

export default function build({ palette }) {
  const m = materials(palette), g = new THREE.Group();
  const n = Math.round(P.totalRise / P.rise), r = P.totalRise / n, gw = P.going, steps = n - 1;   // top step is the floor
  // stringer: the saw-tooth top edge, then a straight underside parallel to the pitch
  const s = new THREE.Shape();
  const ang = Math.atan2(r, gw), drop = P.stringer.deep / Math.cos(ang);
  s.moveTo(0, 0);
  for (let i = 0; i < steps; i++) { s.lineTo(i * gw, (i + 1) * r); s.lineTo((i + 1) * gw, (i + 1) * r); }
  s.lineTo(steps * gw, n * r);
  s.lineTo(steps * gw + 0.05, n * r);
  s.lineTo(steps * gw + 0.05, n * r - drop);
  s.lineTo(drop / Math.tan(ang), 0);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: P.stringer.thick, bevelEnabled: false });
  [0, P.width - P.stringer.thick].forEach((z) => {
    const st = new THREE.Mesh(geo, m.timberDark);
    st.position.z = z;
    g.add(st);
  });
  for (let i = 0; i < steps; i++) {
    g.add(box(gw + P.nosing, P.tread, P.width + 0.04, m.hardwood, i * gw + gw / 2 - P.nosing / 2, (i + 1) * r + P.tread / 2, P.width / 2));
  }
  g.add(box(0.6, 0.05, P.width + 0.2, m.timber, steps * gw + 0.35, n * r + 0.025, P.width / 2));   // floor edge at the top, for scale
  g.rotation.y = THREE.MathUtils.degToRad(35);   // side-on to the viewer's default camera, so the pitch reads
  return g;
}
