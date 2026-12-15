// TessellateModifier then SimplexNoise: a box gains enough triangles to be inflated and roughened into a pebble.
import * as THREE from 'three';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import { SimplexNoise } from 'three/addons/math/SimplexNoise.js';

export default function build({ palette }) {
  const box = new THREE.BoxGeometry(1.6, 1.2, 1.2).toNonIndexed();
  const fine = new TessellateModifier(0.06, 8).modify(box);
  const noise = new SimplexNoise({ random: (() => { let s = 5; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })() });
  const p = fine.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const round = v.clone().normalize().multiplyScalar(0.95).lerp(v, 0.45);          // halfway between box and sphere
    const n = noise.noise3d(v.x * 1.6, v.y * 1.6, v.z * 1.6) * 0.06;
    round.addScaledVector(round.clone().normalize(), n);
    p.setXYZ(i, round.x, round.y, round.z);
  }
  fine.deleteAttribute('normal');
  const merged = fine;
  merged.computeVertexNormals();
  const mesh = new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ color: palette.metal, roughness: 0.75, flatShading: true }));
  return { object: mesh, frame: (dt) => { mesh.rotation.y += dt * 0.2; } };
}
