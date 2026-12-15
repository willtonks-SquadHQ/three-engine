// TextGeometry in Droid Sans Mono, drawn as EdgesGeometry lines (made wide with LineSegments2) over a dim solid.
import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import fontUrl from 'asset:fonts/droid-sans-mono/droid_sans_mono_regular.typeface.json';

export default async function build({ palette }) {
  const font = await new FontLoader().loadAsync(fontUrl);
  const geometry = new TextGeometry('{ edges }', { font, size: 0.6, depth: 0.25, curveSegments: 10, bevelEnabled: false });
  geometry.center();
  const solid = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: palette.stage, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  // EdgesGeometry, then LineSegments2 so the outline can be wider than WebGL's fixed 1 px lines
  const outline = new LineSegmentsGeometry().fromEdgesGeometry(new THREE.EdgesGeometry(geometry, 20));
  solid.add(new LineSegments2(outline, new LineMaterial({ color: palette.accent, linewidth: 2.5 })));
  return { object: solid, frame: (dt, time) => { solid.rotation.y = Math.sin(time * 0.4) * 0.6; solid.rotation.x = Math.sin(time * 0.3) * 0.15; } };
}
