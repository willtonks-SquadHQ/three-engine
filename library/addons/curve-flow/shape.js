// Flow: one long mesh of blocks bent along a closed curve on the GPU and slid round it each frame.
import * as THREE from 'three';
import { Flow } from 'three/addons/modifiers/CurveModifier.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export default function build({ palette }) {
  const curve = new THREE.CatmullRomCurve3([[1.6, 0, 0], [0.6, 0.5, 1.2], [-1, 0.2, 1], [-1.6, 0.7, -0.2], [-0.4, 0.3, -1.3], [1, 0.6, -1]]
    .map((p) => new THREE.Vector3(...p)), true, 'centripetal');
  // a train: blocks laid end to end along x (Flow bends along the mesh's x axis)
  const cars = [];
  for (let i = 0; i < 8; i++) cars.push(new THREE.BoxGeometry(0.34, 0.16, 0.18, 12, 1, 1).translate((i - 3.5) * 0.38, 0, 0));
  const train = new THREE.Mesh(mergeGeometries(cars), new THREE.MeshStandardMaterial({ color: palette.accent, roughness: 0.4 }));
  const flow = new Flow(train);
  flow.updateCurve(0, curve);
  flow.object3D.traverse((o) => { o.frustumCulled = false; });   // the shader moves it, so its bounding box is wrong
  const group = new THREE.Group();
  group.add(flow.object3D);
  const track = new THREE.Mesh(new THREE.TubeGeometry(curve, 300, 0.04, 10, true), new THREE.MeshStandardMaterial({ color: palette.metal, metalness: 0.8, roughness: 0.3 }));
  track.position.y = -0.1;
  group.add(track);
  flow.moveAlongCurve(0.1);
  return { object: group, frame: (dt) => flow.moveAlongCurve(dt * 0.06) };
}
