// Solid brick wall in English bond: a course of stretchers, then a course of headers, with queen closers at the ends.
// Two leaves thick (about 230 mm). Brick 230 x 110 x 76, 10 mm joints (typical sizes, a guide only).
import * as THREE from 'three';
import { materials, box } from '../_lib/parts.js';

const P = { length: 2.9, courses: 14, brick: [0.23, 0.076, 0.11], joint: 0.01, seed: 11 };

export default function build({ palette }) {
  const m = materials(palette), g = new THREE.Group();
  const [bl, bh, bd] = P.brick, j = P.joint, ch = bh + j, L = P.length, T = bl;   // wall as thick as a brick is long
  const list = [];   // { x, y, z, w, d }
  for (let c = 0; c < P.courses; c++) {
    const y = c * ch + j + bh / 2;
    if (c % 2 === 0) {   // stretchers on both faces
      for (let x = 0; x + bl <= L + 1e-6; x += bl + j) [-1, 1].forEach((s) => list.push({ x: x + bl / 2, y, z: s * (T - bd) / 2, w: bl, d: bd }));
    } else {             // headers run through the wall; a queen closer after the first keeps the bond
      let x = 0;
      list.push({ x: bd / 2, y, z: 0, w: bd, d: T }); x += bd + j;
      list.push({ x: x + bd / 4, y, z: 0, w: bd / 2, d: T, closer: true }); x += bd / 2 + j;
      while (x + bd <= L - bd / 2 - j + 1e-6) { list.push({ x: x + bd / 2, y, z: 0, w: bd, d: T }); x += bd + j; }
      const rest = L - x;
      if (rest > 0.02) list.push({ x: x + rest / 2, y, z: 0, w: rest, d: T, closer: true });
    }
  }
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, bh, 1), m.brick, list.length);
  const o = new THREE.Object3D(), tint = new THREE.Color();
  let seed = P.seed;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  list.forEach((it, i) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.w, 1, it.d);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    // headers fire a touch darker, which is what makes English bond read as stripes
    const dark = it.d === T ? 0.06 : 0;
    mesh.setColorAt(i, tint.setHSL(0.025 + rnd() * 0.02, 0.5, 0.36 - dark + rnd() * 0.08));
  });
  mesh.instanceMatrix.needsUpdate = true;
  g.add(mesh);
  const H = P.courses * ch + j;
  g.add(box(L, H, T - 0.012, m.mortar, L / 2, H / 2, 0));
  return g;
}
