// A seashell: the classic parametric shell surface (a tube that grows exponentially as it winds) through ParametricGeometry.
import * as THREE from 'three';
import { ParametricGeometry } from 'three/addons/geometries/ParametricGeometry.js';

export default function build({ palette }) {
  // the classic seashell surface: u winds three turns, v goes round the tube; e^(u / 6pi) sets the growth
  const shell = (a, b, target) => {
    const u = a * Math.PI * 6, v = b * Math.PI * 2, g = Math.exp(u / (6 * Math.PI)), c2 = Math.cos(v / 2) ** 2;
    const x = 2 * (1 - g) * Math.cos(u) * c2;
    const y = 2 * (-1 + g) * Math.sin(u) * c2;
    const z = 1 - Math.exp(u / (3 * Math.PI)) - Math.sin(v) + g * Math.sin(v);
    target.set(x, -z, y);
  };
  const g = new ParametricGeometry(shell, 400, 48);
  const colours = [], c = new THREE.Color(), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = g.attributes.uv.getX(i);
    c.copy(palette.paper).lerp(palette.accent, 0.5 + 0.5 * Math.sin(u * 60));   // growth bands
    colours.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  const mesh = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.35, clearcoat: 0.7, side: THREE.DoubleSide }));
  return { object: mesh, frame: (dt) => { mesh.rotation.y += dt * 0.2; } };
}
