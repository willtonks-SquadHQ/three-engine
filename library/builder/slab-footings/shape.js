// Concrete slab on ground, cut away: 100 mm slab, edge and internal beams, pad footings, mesh and vapour barrier
// showing where one corner of the slab has been left off. Typical residential sizes, a guide only.
import * as THREE from 'three';
import { materials, box } from '../_lib/parts.js';

const P = { length: 6, width: 4.2, slab: 0.1, beam: { w: 0.3, d: 0.45 }, pad: { size: 0.6, d: 0.35 }, mesh: 0.2 };

export default function build({ palette }) {
  const m = materials(palette), g = new THREE.Group();
  const { length: L, width: W, slab: t } = P, bw = P.beam.w, bd = P.beam.d;
  const top = 0, under = -t;
  // edge beams all round and one internal beam across the middle
  [[L, bw, 0, -W / 2 + bw / 2], [L, bw, 0, W / 2 - bw / 2]].forEach(([l, w, x, z]) => g.add(box(l, bd, w, m.concrete, x, top - bd / 2, z)));
  [[-L / 2 + bw / 2], [L / 2 - bw / 2], [0]].forEach(([x]) => g.add(box(bw, bd, W, m.concrete, x, top - bd / 2, 0)));
  // pad footings under the beam crossings
  [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1]].forEach(([sx, sz]) => {
    const x = sx * (L / 2 - bw / 2), z = sz * (W / 2 - bw / 2);
    g.add(box(P.pad.size, P.pad.d, P.pad.size, m.concreteCut, x, top - bd - P.pad.d / 2, z));
  });
  // slab in three pieces: the front-right quarter is left off to show what is underneath
  const qx = L / 4, qz = W / 4;
  g.add(box(L, t, W / 2, m.concrete, 0, top - t / 2, -W / 4));
  g.add(box(L / 2, t, W / 2, m.concrete, -L / 4, top - t / 2, W / 4));
  // in the open quarter: vapour barrier and a mesh of bars on chairs
  g.add(box(L / 2 - bw, 0.004, W / 2 - bw, new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: 0.6 }), qx, under + 0.002, qz));
  const bars = new THREE.Group(), r = 0.005;
  const barGeoX = new THREE.CylinderGeometry(r, r, L / 2 - bw, 6), barGeoZ = new THREE.CylinderGeometry(r, r, W / 2 - bw, 6);
  for (let z = -qz + bw / 2 + P.mesh / 2; z < qz - bw / 2; z += P.mesh) {
    const b = new THREE.Mesh(barGeoX, m.rebar); b.rotation.z = Math.PI / 2; b.position.set(qx, under + 0.05, qz + z); bars.add(b);
  }
  for (let x = -qx + bw / 2 + P.mesh / 2; x < qx - bw / 2; x += P.mesh) {
    const b = new THREE.Mesh(barGeoZ, m.rebar); b.rotation.x = Math.PI / 2; b.position.set(qx + x, under + 0.06, qz); bars.add(b);
  }
  g.add(bars);
  return g;
}
