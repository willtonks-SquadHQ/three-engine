// SimplexNoise in three octaves lifts a PlaneGeometry into terrain, coloured by height.
import * as THREE from 'three';
import { SimplexNoise } from 'three/addons/math/SimplexNoise.js';

export default function build({ palette }) {
  let s = 3;
  const noise = new SimplexNoise({ random: () => ((s = (s * 16807) % 2147483647) / 2147483647) });
  const g = new THREE.PlaneGeometry(4, 4, 200, 200);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  const colours = new Float32Array(p.count * 3);
  const low = palette.accent2.clone(), mid = palette.paper.clone(), high = palette.accent.clone(), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    let h = noise.noise(x * 0.5, z * 0.5) * 0.5 + noise.noise(x * 1.3, z * 1.3) * 0.2 + noise.noise(x * 3.5, z * 3.5) * 0.06;
    const edge = Math.max(Math.abs(x), Math.abs(z)) / 2;
    h = Math.max(h, -0.1) * (1 - Math.pow(edge, 4));                       // settle to a flat rim
    p.setY(i, h);
    const k = THREE.MathUtils.clamp((h + 0.1) / 0.7, 0, 1);
    if (k < 0.5) c.copy(low).lerp(mid, k * 2); else c.copy(mid).lerp(high, (k - 0.5) * 2);
    c.toArray(colours, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true }));
}
