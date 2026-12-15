// Shared by the tex-* entries: shows a PBR texture set (colour, normal, ARM) on a short wall slab and a sphere.
// ARM packs ambient occlusion (red), roughness (green) and metalness (blue) in one image, as Poly Haven ships it.
import * as THREE from 'three';
import { loadColourTexture, loadDataTexture } from '../../kit/kit.js';

export async function textureSample(ctx, maps, { repeat = 2, metal = false } = {}) {
  const [map, normalMap, arm] = await Promise.all([
    loadColourTexture(maps.diff, ctx.renderer, repeat),
    maps.normal ? loadDataTexture(maps.normal, repeat) : null,
    maps.arm ? loadDataTexture(maps.arm, repeat) : null,
  ]);
  const material = new THREE.MeshStandardMaterial({
    map, normalMap, aoMap: arm, roughnessMap: arm, metalnessMap: metal ? arm : null,
    roughness: 1, metalness: metal ? 1 : 0,
  });
  // aoMap reads the second UV set (uv1); these geometries only have one, so share it.
  const withUv1 = (g) => { g.setAttribute('uv1', g.attributes.uv); return g; };
  const group = new THREE.Group();
  const slab = new THREE.Mesh(withUv1(new THREE.BoxGeometry(2.4, 1.6, 0.25)), material);
  slab.position.set(0, 0.8, -0.3);
  const ball = new THREE.Mesh(withUv1(new THREE.SphereGeometry(0.42, 64, 32)), material);
  ball.position.set(0.75, 0.42, 0.45);
  group.add(slab, ball);
  return group;
}
