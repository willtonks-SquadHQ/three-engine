// Concrete barrier: a free model (CC0 1.0), packed into the page as a .glb so it loads with no server.
// Source: https://polyhaven.com/a/concrete_road_barrier_02
import * as THREE from 'three';
import url from 'asset:models/jersey-barrier/concrete_road_barrier_02_1k.glb';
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
