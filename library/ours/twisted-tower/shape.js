// Twisted stacked tower: thin rounded slabs stacked up, each turned a little more than the one below, narrowing
// towards the top and shifting from one colour to another. One InstancedMesh, so it stays cheap.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const P = { floors: 64, height: 6, base: 1.6, top: 0.7, twist: Math.PI * 0.9, gap: 0.35 };

export default function build({ palette, still }) {
  const step = P.height / P.floors;
  const geo = new RoundedBoxGeometry(1, step * (1 - P.gap), 1, 2, 0.02);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.2 });
  const mesh = new THREE.InstancedMesh(geo, mat, P.floors);
  const o = new THREE.Object3D(), c = new THREE.Color();
  const lay = (wave) => {
    for (let i = 0; i < P.floors; i++) {
      const k = i / (P.floors - 1), w = P.base + (P.top - P.base) * k;
      o.position.set(0, i * step + step / 2, 0);
      o.rotation.y = P.twist * k + Math.sin(k * 6 + wave) * 0.12;
      o.scale.set(w, 1, w * 0.62);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  for (let i = 0; i < P.floors; i++) mesh.setColorAt(i, c.copy(palette.ink).lerp(palette.accent, (i / P.floors) ** 1.4));
  lay(0);
  return { object: mesh, frame: (dt, t) => { if (!still) lay(t * 0.8); }, dispose: () => { geo.dispose(); mat.dispose(); } };
}
