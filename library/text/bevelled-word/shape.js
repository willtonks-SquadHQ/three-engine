// TextGeometry with a generous bevel in Droid Serif Bold, polished metal.
import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import fontUrl from 'asset:fonts/droid-serif-bold/droid_serif_bold.typeface.json';

export default async function build({ palette }) {
  const font = await new FontLoader().loadAsync(fontUrl);
  const geometry = new TextGeometry('Cast', { font, size: 1, depth: 0.3, curveSegments: 16, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.04, bevelSegments: 8 });
  geometry.center();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial({ color: palette.accent, metalness: 1, roughness: 0.22, clearcoat: 0.4 }));
  return { object: mesh, frame: (dt, time) => { mesh.rotation.y = Math.sin(time * 0.5) * 0.45; } };
}
