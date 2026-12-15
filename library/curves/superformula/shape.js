// ParametricGeometry from a 3D superformula (two polar superformulas multiplied like a sphere's latitude and longitude).
import * as THREE from 'three';
import { ParametricGeometry } from 'three/addons/geometries/ParametricGeometry.js';

function sf(angle, m, n1, n2, n3, a = 1, b = 1) {
  const t1 = Math.pow(Math.abs(Math.cos((m * angle) / 4) / a), n2);
  const t2 = Math.pow(Math.abs(Math.sin((m * angle) / 4) / b), n3);
  return Math.pow(t1 + t2, -1 / n1);
}

export default function build({ palette }) {
  const shape = (u, v, target) => {
    const theta = (u - 0.5) * Math.PI * 2, phi = (v - 0.5) * Math.PI;
    const r1 = sf(theta, 7, 0.2, 1.7, 1.7), r2 = sf(phi, 7, 0.2, 1.7, 1.7);
    target.set(r1 * Math.cos(theta) * r2 * Math.cos(phi), r2 * Math.sin(phi), r1 * Math.sin(theta) * r2 * Math.cos(phi));
  };
  const mesh = new THREE.Mesh(new ParametricGeometry(shape, 220, 110), new THREE.MeshPhysicalMaterial({ color: palette.accent2, roughness: 0.25, clearcoat: 0.8 }));
  return { object: mesh, frame: (dt) => { mesh.rotation.y += dt * 0.2; } };
}
