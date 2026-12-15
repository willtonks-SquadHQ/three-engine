// Floating voxel island: a height field of cubes from simplex noise, sand at the shore, grass, rock and snow on top,
// a rough rock underside tapering to a point, and a few cube trees. Every cube is one instance of one mesh.
import * as THREE from 'three';
import { SimplexNoise } from 'three/addons/math/SimplexNoise.js';

const P = { radius: 14, size: 0.25, seed: 4, water: 0.5 };

function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) / 2147483647); }

export default function build({ palette, still }) {
  const rnd = rng(P.seed), noise = new SimplexNoise({ random: rnd });
  const cells = [];
  const col = { sand: new THREE.Color(0xe3cf9a), grass: new THREE.Color(0x6aa84f), deep: new THREE.Color(0x3f7d3a), rock: new THREE.Color(0x8a8580), snow: new THREE.Color(0xf4f4f0), under: new THREE.Color(0x6b5a48), leaf: new THREE.Color(0x2f6b3a), trunk: new THREE.Color(0x7a5534) };
  const R = P.radius;
  for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) {
    const d = Math.hypot(x, z) / R;
    if (d > 1) continue;
    const n = noise.noise(x * 0.09, z * 0.09) * 0.6 + noise.noise(x * 0.22, z * 0.22) * 0.25;
    const h = Math.max(1, Math.round((1 - d * d) * 9 + n * 6));
    for (let y = 0; y < h; y++) {
      const top = y === h - 1;
      let c = col.under;
      if (top) c = h <= 2 ? col.sand : h <= 6 ? (n > 0.1 ? col.deep : col.grass) : h <= 9 ? col.rock : col.snow;
      else if (y > h - 3) c = h <= 2 ? col.sand : col.under;
      if (top || y === 0 || d > 0.8) cells.push([x, y, z, c]);   // skip hidden insides
    }
    const depth = Math.round((1 - d) * 10 + noise.noise(x * 0.3 + 9, z * 0.3) * 3);
    for (let y = 1; y <= depth; y++) if (y === depth || d > 0.75 - y * 0.05) cells.push([x, -y, z, col.under.clone().multiplyScalar(0.8 - y * 0.03)]);
    if (h > 3 && h < 8 && rnd() < 0.035) {   // cube trees
      for (let y = h; y < h + 3; y++) cells.push([x, y, z, col.trunk]);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let y = h + 3; y < h + 5; y++) if (Math.abs(a) + Math.abs(b) + (y - h - 3) < 3) cells.push([x + a, y, z + b, col.leaf]);
    }
  }
  const s = P.size, geo = new THREE.BoxGeometry(s, s, s);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true });
  const mesh = new THREE.InstancedMesh(geo, mat, cells.length);
  const o = new THREE.Object3D();
  cells.forEach(([x, y, z, c], i) => {
    o.position.set(x * s, y * s, z * s);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    mesh.setColorAt(i, c);
  });
  mesh.computeBoundingSphere();
  const group = new THREE.Group();
  group.add(mesh);
  return { object: group, frame: (dt, t) => { if (!still) { group.position.y = Math.sin(t * 0.8) * 0.08; group.rotation.y = t * 0.08; } }, dispose: () => { geo.dispose(); mat.dispose(); } };
}
