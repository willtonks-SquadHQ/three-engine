// TeapotGeometry: the Utah teapot built from its original Bezier patches, in glazed ceramic.
import * as THREE from 'three';
import { TeapotGeometry } from 'three/addons/geometries/TeapotGeometry.js';

export default function build({ palette }) {
  const mesh = new THREE.Mesh(new TeapotGeometry(1, 16),
    new THREE.MeshPhysicalMaterial({ color: palette.accent2, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 }));
  return { object: mesh, frame: (dt) => { mesh.rotation.y += dt * 0.25; } };
}
