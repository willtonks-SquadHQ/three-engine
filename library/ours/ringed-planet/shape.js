// Low-poly planet with rings: a faceted icosphere pushed out by noise into oceans, land and peaks, a tilted ring of
// a few thousand instanced rocks, and a small moon on its own orbit.
import * as THREE from 'three';
import { SimplexNoise } from 'three/addons/math/SimplexNoise.js';

const P = { radius: 1.4, detail: 5, rocks: 2200, seed: 9 };

export default function build({ palette, still }) {
  let s = P.seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const noise = new SimplexNoise({ random: rnd });
  const g = new THREE.Group();
  const geo = new THREE.IcosahedronGeometry(P.radius, P.detail);   // polyhedron geometries are already non-indexed
  const pos = geo.attributes.position, colours = [];
  const sea = new THREE.Color(0x2c6e9b), shore = new THREE.Color(0xe0cf98), land = new THREE.Color(0x5f9a4c), peak = new THREE.Color(0xeeeeea);
  const v = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < pos.count; i += 3) {   // per face, so each facet gets one height and one colour
    const centre = new THREE.Vector3();
    for (let k = 0; k < 3; k++) centre.add(v.fromBufferAttribute(pos, i + k));
    centre.divideScalar(3).normalize();
    const n = noise.noise3d(centre.x * 1.2, centre.y * 1.2, centre.z * 1.2) * 0.8 + noise.noise3d(centre.x * 3, centre.y * 3, centre.z * 3) * 0.2;
    const h = Math.max(0, n);
    c.copy(n < 0 ? sea : n < 0.06 ? shore : n < 0.5 ? land : peak);
    for (let k = 0; k < 3; k++) {
      v.fromBufferAttribute(pos, i + k).normalize().multiplyScalar(P.radius * (1 + h * 0.12));
      pos.setXYZ(i + k, v.x, v.y, v.z);
      colours.push(c.r, c.g, c.b);
    }
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geo.computeVertexNormals();
  const planet = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  g.add(planet);
  const ring = new THREE.Group();
  const rocks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.03, 0), new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), P.rocks);
  const o = new THREE.Object3D();
  for (let i = 0; i < P.rocks; i++) {
    const a = rnd() * Math.PI * 2, r = 2.1 + rnd() ** 0.7 * 1.0 * (rnd() < 0.15 ? 1.1 : 1);
    o.position.set(Math.cos(a) * r, (rnd() - 0.5) * 0.05, Math.sin(a) * r);
    o.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    o.scale.setScalar(0.4 + rnd() * 1.4);
    o.updateMatrix();
    rocks.setMatrixAt(i, o.matrix);
    rocks.setColorAt(i, c.copy(palette.paper).lerp(palette.accent, rnd() * 0.5).multiplyScalar(0.7 + rnd() * 0.3));
  }
  ring.add(rocks);
  ring.rotation.set(0.42, 0, 0.18);
  g.add(ring);
  const moon = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), new THREE.MeshStandardMaterial({ color: 0xb8b2a8, flatShading: true, roughness: 1 }));
  g.add(moon);
  const place = (t) => { moon.position.set(Math.cos(t * 0.5) * 3.6, Math.sin(t * 0.5) * 0.9 + 0.6, Math.sin(t * 0.5) * 3.6); };
  place(1.2);
  return { object: g, frame: (dt, t) => { if (still) return; planet.rotation.y = t * 0.12; rocks.rotation.y = t * 0.05; place(t + 1.2); } };
}
