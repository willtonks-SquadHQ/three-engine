// Shared by the sky-* entries: an HDRI lights and backs a row of spheres (chrome, glossy paint, satin, rough clay).
// It replaces the viewer's studio environment and background while shown, and puts them back on dispose.
import * as THREE from 'three';
import { loadHDR, disposeObject } from '../../kit/kit.js';

export async function skySample(ctx, url) {
  const { scene, renderer, palette } = ctx;
  const before = { environment: scene.environment, background: scene.background };
  const { env, background } = await loadHDR(url, renderer);
  scene.environment = env;
  scene.background = background;
  const finishes = [
    { color: 0xffffff, metalness: 1, roughness: 0.02 },
    { color: palette.accent, metalness: 0, roughness: 0.08, clearcoat: 1 },
    { color: palette.accent2, metalness: 0.4, roughness: 0.35 },
    { color: palette.paper, metalness: 0, roughness: 0.9 },
  ];
  const group = new THREE.Group();
  finishes.forEach((f, i) => {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.5, 64, 32), new THREE.MeshPhysicalMaterial(f));
    ball.position.set((i - 1.5) * 1.15, 0.5, 0);
    group.add(ball);
  });
  return {
    object: group,
    dispose() {
      disposeObject(group);
      env.dispose();
      background.dispose();
      scene.environment = before.environment;
      scene.background = before.background;
    },
  };
}
