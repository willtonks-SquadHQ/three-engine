// SimplifyModifier: the same torus knot at full detail and with about 90% of its vertices removed. Both show their wireframe.
import * as THREE from 'three';
import { SimplifyModifier } from 'three/addons/modifiers/SimplifyModifier.js';

export default async function build({ palette }) {
  const full = new THREE.TorusKnotGeometry(0.7, 0.25, 200, 32);
  const lite = await new SimplifyModifier().modify(full.clone(), Math.floor(full.attributes.position.count * 0.9));
  lite.computeVertexNormals();
  const group = new THREE.Group();
  [[full, -1.1, palette.accent2], [lite, 1.1, palette.accent]].forEach(([g, x, colour]) => {
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: colour, roughness: 0.5, flatShading: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
    mesh.add(new THREE.LineSegments(new THREE.WireframeGeometry(g), new THREE.LineBasicMaterial({ color: palette.ink, transparent: true, opacity: 0.35 })));
    mesh.position.x = x;
    group.add(mesh);
  });
  return group;
}
