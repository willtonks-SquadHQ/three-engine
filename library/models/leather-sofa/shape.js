// Timber and leather sofa: a free model (CC BY 4.0 and CC0 1.0), packed into the page as a .glb so it loads with no server.
// Source: https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/SheenWoodLeatherSofa
import * as THREE from 'three';
import url from 'asset:models/leather-sofa/SheenWoodLeatherSofa.glb';
import { loadGLB } from '../../../kit/kit.js';

export default async function build() {
  const gltf = await loadGLB(url);
  const object = gltf.scene;
  if (!gltf.animations.length) return object;
  // Play the model's first animation.
  const mixer = new THREE.AnimationMixer(object);
  mixer.clipAction(gltf.animations[0]).play();
  mixer.update(0.5);   // a pose part-way in, so the still frame is not the rest pose
  return { object, frame: (dt) => mixer.update(dt) };
}
