// ShapeGeometry: a leaf drawn with bezier curves, repeated round a centre like a flat rosette.
import * as THREE from 'three';

export default function build({ palette }) {
  const leaf = new THREE.Shape();
  leaf.moveTo(0, 0);
  leaf.bezierCurveTo(0.35, 0.25, 0.35, 0.8, 0, 1.2);
  leaf.bezierCurveTo(-0.35, 0.8, -0.35, 0.25, 0, 0);
  const geometry = new THREE.ShapeGeometry(leaf, 32);
  const group = new THREE.Group();
  const colours = [palette.accent, palette.accent2];
  for (let i = 0; i < 10; i++) {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: colours[i % 2], side: THREE.DoubleSide, roughness: 0.6 }));
    mesh.rotation.z = (i / 10) * Math.PI * 2;
    mesh.position.z = i * 0.003;
    group.add(mesh);
  }
  group.position.y = 1.3;
  return { object: group, frame: (dt) => { group.rotation.z += dt * 0.15; } };
}
