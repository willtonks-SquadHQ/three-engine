// Corrugated iron: a Poly Haven texture set (CC0) at 1k on a wall slab and a sphere.
import diff from 'asset:textures/corrugated-iron/diff_1k.jpg';
import normal from 'asset:textures/corrugated-iron/nor_gl_1k.jpg';
import arm from 'asset:textures/corrugated-iron/arm_1k.jpg';
import { textureSample } from '../texture-sample.js';

export default function build(ctx) {
  return textureSample(ctx, { diff, normal, arm }, { repeat: 1, metal: true });
}
