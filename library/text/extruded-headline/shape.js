// Two lines of deep TextGeometry; material group 0 (faces) light, group 1 (sides) in the accent colour.
import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import fontUrl from 'asset:fonts/droid-sans/droid_sans_bold.typeface.json';

export default async function build({ palette }) {
  const font = await new FontLoader().loadAsync(fontUrl);
  const geometry = new TextGeometry('MAKE IT\nSOLID', { font, size: 0.7, depth: 0.6, curveSegments: 8, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 2 });
  geometry.center();
  const faces = new THREE.MeshStandardMaterial({ color: palette.paper, roughness: 0.5 });
  const sides = new THREE.MeshStandardMaterial({ color: palette.accent, roughness: 0.6 });
  const mesh = new THREE.Mesh(geometry, [faces, sides]);
  mesh.rotation.set(-0.12, -0.35, 0);
  return mesh;
}
