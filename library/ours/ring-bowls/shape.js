// Stacked bowls of rings: three bowls nested inside each other, each built from stacked torus rings whose radius
// follows a bowl curve. The rings ripple in a slow wave down the stack. All rings share one InstancedMesh.
import * as THREE from 'three';

const P = { bowls: 3, rings: 22, tube: 0.035, gap: 0.6 };

export default function build({ palette, still }) {
  const count = P.bowls * P.rings;
  const geo = new THREE.TorusGeometry(1, P.tube, 12, 96);
  geo.rotateX(Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0.6 });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const o = new THREE.Object3D(), c = new THREE.Color();
  const cols = [palette.accent, palette.accent2, palette.metal || palette.paper];
  const lay = (t) => {
    let n = 0;
    for (let b = 0; b < P.bowls; b++) {
      const size = 2.2 - b * 0.55, lift = b * P.gap;
      for (let i = 0; i < P.rings; i++) {
        const k = i / (P.rings - 1), r = size * Math.sqrt(0.05 + k * 0.95);
        const wave = Math.sin(t * 1.5 - k * 5 - b) * 0.04;
        o.position.set(0, lift + k * size * 0.75 + wave, 0);
        o.scale.set(r, 1 + k * 0.3, r);
        o.rotation.set(Math.sin(t * 0.6 + k * 3 + b) * 0.05, 0, 0);
        o.updateMatrix();
        mesh.setMatrixAt(n, o.matrix);
        n++;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  let n = 0;
  for (let b = 0; b < P.bowls; b++) for (let i = 0; i < P.rings; i++) mesh.setColorAt(n++, c.copy(cols[b]).multiplyScalar(0.75 + (i / P.rings) * 0.35));
  lay(0.5);
  mesh.computeBoundingSphere();
  return { object: mesh, frame: (dt, t) => { if (!still) lay(t); }, dispose: () => { geo.dispose(); mat.dispose(); } };
}
