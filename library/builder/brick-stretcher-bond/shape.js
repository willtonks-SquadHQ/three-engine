// Brick wall in stretcher bond: every course offset by half a brick, cut bricks at the ends, recessed mortar.
// Typical Australian brick: 230 x 110 x 76 with 10 mm joints, so seven courses rise about 600 mm.
import * as THREE from 'three';
import { materials, box } from '../_lib/parts.js';

const P = { length: 3.2, courses: 16, brick: [0.23, 0.076, 0.11], joint: 0.01, seed: 7 };

export default function build({ palette }) {
  const m = materials(palette), g = new THREE.Group();
  const [bl, bh, bd] = P.brick, j = P.joint, unit = bl + j, ch = bh + j, L = P.length;
  const list = [];
  for (let c = 0; c < P.courses; c++) {
    for (let x = c % 2 ? -unit / 2 : 0; x < L; x += unit) {
      const a = Math.max(x, 0), b = Math.min(x + bl, L);
      if (b - a > 0.02) list.push({ x: (a + b) / 2, w: b - a, y: c * ch + j + bh / 2 });
    }
  }
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, bh, bd), m.brick, list.length);
  const o = new THREE.Object3D(), tint = new THREE.Color();
  let seed = P.seed;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  list.forEach((it, i) => {
    o.position.set(it.x, it.y, 0);
    o.scale.set(it.w, 1, 1);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    mesh.setColorAt(i, tint.setHSL(0.03 + rnd() * 0.02, 0.45 + rnd() * 0.15, 0.32 + rnd() * 0.12));   // kiln variation
  });
  mesh.instanceMatrix.needsUpdate = true;
  g.add(mesh);
  const H = P.courses * ch + j;
  g.add(box(L, H, bd - 0.012, m.mortar, L / 2, H / 2, 0));   // mortar sits 6 mm back from the face (ironed joint)
  return g;
}
