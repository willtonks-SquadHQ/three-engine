// A free model from Poly Haven (CC0), packed into the page as a .glb so it loads with no server.
import url from 'asset:models/wooden-stool/wooden_stool_02_1k.glb';
import { loadGLB } from '../../../kit/kit.js';

export default async function build() {
  const gltf = await loadGLB(url);
  return gltf.scene;
}
