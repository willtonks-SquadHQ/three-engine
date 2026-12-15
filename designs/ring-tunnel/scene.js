// Ring tunnel: an endless tunnel of glowing segmented rings along a winding path. The camera travels forward; rings
// that pass behind it are moved back to the far end, so a fixed set of instances makes a tunnel with no end.
// Colour shifts slowly along the tunnel; fog and bloom do the depth. Made here (15 Dec 2026).
import * as THREE from 'three';
import { addBloom } from '../_lib/fx.js';

const P = { rings: 80, gap: 2.4, segs: 18, radius: 4, speed: 11 };

export default function build(api) {
  const { scene, camera, still } = api;
  const bg = new THREE.Color(0x05050b);
  scene.background = bg;
  scene.fog = new THREE.Fog(bg, 20, P.rings * P.gap * 0.85);
  camera.far = 400;
  const L = P.rings * P.gap;
  const path = (z, out = new THREE.Vector3()) => out.set(Math.sin(z * 0.035) * 7 + Math.sin(z * 0.011) * 5, Math.cos(z * 0.027) * 4, z);
  const segArc = (Math.PI * 2) / P.segs;
  const segGeo = new THREE.BoxGeometry(P.radius * segArc * 0.72, 0.12, 0.12);
  const mesh = new THREE.InstancedMesh(segGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), P.rings * P.segs);
  scene.add(mesh);
  const holder = new THREE.Object3D(), seg = new THREE.Object3D(), c = new THREE.Color();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), look = new THREE.Vector3();
  const layout = (s) => {
    for (let i = 0; i < P.rings; i++) {
      const dist = (((i * P.gap - s) % L) + L) % L;
      const z = -s - dist;
      path(z, a); path(z - 1, b);
      holder.position.copy(a);
      holder.lookAt(b);
      holder.updateMatrix();
      const spin = (i % 2 ? 1 : -1) * s * 0.02 + i * 0.3;
      const hue = (0.58 + Math.sin((z * 0.004) + 1) * 0.12 + (i % 6 === 0 ? 0.45 : 0)) % 1;
      for (let k = 0; k < P.segs; k++) {
        const ang = k * segArc + spin;
        seg.position.set(Math.cos(ang) * P.radius, Math.sin(ang) * P.radius, 0);
        seg.rotation.set(0, 0, ang + Math.PI / 2);
        seg.updateMatrix();
        seg.matrix.premultiply(holder.matrix);
        mesh.setMatrixAt(i * P.segs + k, seg.matrix);
        mesh.setColorAt(i * P.segs + k, c.setHSL(hue, 0.9, i % 6 === 0 ? 0.6 : 0.45).multiplyScalar(i % 6 === 0 ? 1.8 : 0.7));
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
  };
  mesh.frustumCulled = false;
  addBloom(api, 0.75, 0.4, 0.35);
  return (dt, t) => {
    const s = (still ? 20 : t + 20) * P.speed;
    layout(s);
    path(-s, a);
    path(-s - 10, look);
    camera.position.set(a.x + api.pointer.x * 1.2, a.y + api.pointer.y * 0.8, a.z);
    camera.lookAt(look);
  };
}
