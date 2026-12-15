// InstancedMesh: 120 x 7 tiles following a Mobius strip; each tile is oriented from the surface's tangent and normal.
import * as THREE from 'three';

export default function build({ palette }) {
  const around = 120, across = 7, R = 1.3, W = 1.1;
  const tile = new THREE.BoxGeometry(0.13, 0.03, 0.055);
  const mesh = new THREE.InstancedMesh(tile, new THREE.MeshStandardMaterial({ roughness: 0.4 }), around * across);
  const point = (u, v) => {
    const a = u * Math.PI * 2, half = a / 2;
    return new THREE.Vector3((R + v * Math.cos(half)) * Math.cos(a), v * Math.sin(half), (R + v * Math.cos(half)) * Math.sin(a));
  };
  const m = new THREE.Matrix4(), x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(), c = new THREE.Color();
  let k = 0;
  for (let i = 0; i < around; i++) {
    for (let j = 0; j < across; j++) {
      const u = i / around, v = ((j + 0.5) / across - 0.5) * W;
      const p = point(u, v);
      z.subVectors(point(u + 0.001, v), p).normalize();      // along the strip
      x.subVectors(point(u, v + 0.001), p).normalize();      // across the strip
      y.crossVectors(z, x).normalize();
      x.crossVectors(y, z);
      m.makeBasis(x, y, z).setPosition(p);
      mesh.setMatrixAt(k, m);
      mesh.setColorAt(k, c.copy(palette.accent).lerp(palette.accent2, (Math.sin(u * Math.PI * 4) + 1) / 2));
      k++;
    }
  }
  return { object: mesh, frame: (dt) => { mesh.rotation.y += dt * 0.2; } };
}
