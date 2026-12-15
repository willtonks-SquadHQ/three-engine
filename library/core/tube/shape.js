// TubeGeometry: a closed Catmull-Rom curve through eight points, swept into a pipe.
import * as THREE from 'three';

export default function build({ palette }) {
  const points = [[0, 0, 0], [1, 0.6, 0.4], [1.4, 1.4, -0.4], [0.6, 1.8, -1], [-0.4, 1.2, -1.1], [-1.2, 0.4, -0.4], [-1, -0.2, 0.6], [-0.2, 0.3, 0.9]]
    .map((p) => new THREE.Vector3(...p));
  const curve = new THREE.CatmullRomCurve3(points, true, 'centripetal');
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 400, 0.12, 24, true),
    new THREE.MeshPhysicalMaterial({ color: palette.accent2, roughness: 0.2, clearcoat: 1 }));
  return { object: mesh, frame: (dt) => { mesh.rotation.y += dt * 0.25; } };
}
