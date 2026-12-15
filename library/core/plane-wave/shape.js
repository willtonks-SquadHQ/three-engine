// PlaneGeometry with 120 x 120 segments; the vertices move every frame to make a rolling wave.
import * as THREE from 'three';

export default function build({ palette, still }) {
  const geometry = new THREE.PlaneGeometry(4, 4, 120, 120);
  geometry.rotateX(-Math.PI / 2);
  const pos = geometry.attributes.position;
  const base = Float32Array.from(pos.array);
  const material = new THREE.MeshStandardMaterial({ color: palette.accent2, roughness: 0.35, metalness: 0.1, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geometry, material);
  function wave(t) {
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3], z = base[i * 3 + 2];
      pos.array[i * 3 + 1] = 0.35 + Math.sin(x * 2 + t) * 0.12 + Math.cos(z * 2.4 + t * 0.8) * 0.1 + Math.sin((x + z) * 3 + t * 1.6) * 0.04;
    }
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
  }
  wave(0.7);
  return { object: mesh, frame: (dt, t) => { if (!still) wave(t); } };
}
