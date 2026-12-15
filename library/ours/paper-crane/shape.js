// Folded paper bird: a crane-like figure made of flat paper triangles, with a creased body, a long neck and tail and
// two wings that flap slowly. Built from a handful of points in one BufferGeometry, flat shaded so every fold shows.
import * as THREE from 'three';

const PTS = {
  chestT: [0, 0.55, 0], chestB: [0, 0, 0], back: [0, 0.35, -0.9], belly: [0, 0.05, -0.55], front: [0, 0.3, 0.75],
  neckTip: [0, 1.9, 1.65], headTip: [0, 1.75, 2.05], tailTip: [0, 1.4, -1.9],
  keelL: [-0.18, 0.2, 0.05], keelR: [0.18, 0.2, 0.05],
};
const WING = [[0, 0.5, 0.35], [0, 0.45, -0.45], [-2.4, 0.9, -0.2], [-1.4, 0.75, 0.55]];   // left wing, mirrored for the right

export default function build({ palette, still }) {
  const g = new THREE.Group();
  const paper = new THREE.MeshStandardMaterial({ color: palette.paper, roughness: 0.9, flatShading: true, side: THREE.DoubleSide });
  const inner = new THREE.MeshStandardMaterial({ color: palette.accent, roughness: 0.9, flatShading: true, side: THREE.DoubleSide });
  const tri = (list, mat) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3));
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, mat);
  };
  const p = PTS, L = (a) => [a[0] - 0.12, a[1], a[2]], R = (a) => [a[0] + 0.12, a[1], a[2]];
  g.add(tri([
    p.chestB, L(p.front), p.chestT, p.chestB, p.chestT, R(p.front),
    p.chestB, p.chestT, L(p.back), p.chestB, R(p.back), p.chestT,
    p.chestB, L(p.back), p.belly, p.chestB, p.belly, R(p.back),
    L(p.front), p.neckTip, p.chestT, R(p.front), p.chestT, p.neckTip,
    p.neckTip, L([0, 1.85, 1.75]), p.headTip, p.neckTip, p.headTip, R([0, 1.85, 1.75]),
    L(p.back), p.chestT, p.tailTip, R(p.back), p.tailTip, p.chestT,
  ], paper));
  g.add(tri([p.chestB, p.keelL, L(p.front), p.chestB, R(p.front), p.keelR], inner));
  const wings = [-1, 1].map((side) => {
    const pts = WING.map(([x, y, z]) => [x * side, y, z]);
    const w = new THREE.Group();
    const mesh = tri([pts[0], pts[1], pts[2], pts[0], pts[2], pts[3]], paper);
    const fold = tri([pts[0], pts[3], [pts[3][0] * 0.6, pts[3][1] - 0.15, pts[3][2] - 0.15]], inner);
    w.add(mesh, fold);
    w.position.set(0, 0.45, 0);
    w.children.forEach((m) => m.position.y = -0.45);
    g.add(w);
    return { w, side };
  });
  const flap = (t) => wings.forEach(({ w, side }) => { w.rotation.z = side * (Math.sin(t * 1.4) * 0.35 - 0.1); });
  flap(0.6);
  g.rotation.y = 0.7;   // three-quarter on, so the body and neck read
  return { object: g, frame: (dt, t) => { if (still) return; flap(t); g.position.y = Math.sin(t * 1.4 - 0.6) * 0.06; g.rotation.y = 0.7 + Math.sin(t * 0.3) * 0.5; } };
}
