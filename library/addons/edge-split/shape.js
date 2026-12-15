// EdgeSplitModifier: a low cylinder shaded smooth everywhere (left) and split at 30 degrees (right).
import * as THREE from 'three';
import { EdgeSplitModifier } from 'three/addons/modifiers/EdgeSplitModifier.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export default function build({ palette }) {
  const make = () => {
    const g = mergeVertices(new THREE.CylinderGeometry(0.6, 0.6, 1.2, 10, 1).deleteAttribute('normal').deleteAttribute('uv'));
    g.computeVertexNormals();
    return g;
  };
  const smooth = make();
  const split = new EdgeSplitModifier().modify(make(), THREE.MathUtils.degToRad(30));
  const group = new THREE.Group();
  [[smooth, -0.85], [split, 0.85]].forEach(([g, x]) => {
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: palette.paper, roughness: 0.35, metalness: 0.2 }));
    mesh.position.set(x, 0.6, 0);
    group.add(mesh);
  });
  return group;
}
