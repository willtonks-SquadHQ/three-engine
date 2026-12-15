// Red brick: a Poly Haven texture set (CC0) at 1k on a wall slab and a sphere.
import diff from 'asset:textures/red-brick/diff_1k.jpg';
import normal from 'asset:textures/red-brick/nor_gl_1k.jpg';
import arm from 'asset:textures/red-brick/arm_1k.jpg';
import { textureSample } from '../texture-sample.js';

export default function build(ctx) {
  return textureSample(ctx, { diff, normal, arm }, { repeat: 2, metal: false });
}
