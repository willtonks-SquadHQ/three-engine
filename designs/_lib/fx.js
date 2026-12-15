// Shared helpers for the designs (no meta.json, so build.py skips this folder): bloom, a gradient sky dome, a seeded
// random, timeline easing, and a redraw for scenes that finish loading after the single reduced-motion frame.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// Bloom through a composer; OutputPass goes last so tone mapping and colour space happen once, at the end.
export function addBloom(api, strength = 0.8, radius = 0.5, threshold = 0.8) {
  const { renderer, scene, camera } = api;
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), strength, radius, threshold);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  api.onResize.push((w, h) => composer.setSize(w, h));
  api.render = () => composer.render();
  return { composer, bloom };
}

export function redraw(api) {
  if (api.render) api.render(); else api.renderer.render(api.scene, api.camera);
}

// A big inside-out sphere with a three-stop vertical gradient: horizon, middle and top colours.
export function skyDome(horizon, middle, top, radius = 400) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { cH: { value: new THREE.Color(horizon) }, cM: { value: new THREE.Color(middle) }, cT: { value: new THREE.Color(top) } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 cH, cM, cT; varying vec3 vDir;
      void main(){ float y = max(vDir.y, 0.0);
        vec3 c = mix(cH, cM, smoothstep(0.0, 0.18, y)); c = mix(c, cT, smoothstep(0.15, 0.7, y));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 24), mat);
  dome.renderOrder = -1;
  return dome;
}

export function rng(seed = 1) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const span = (t, start, dur) => clamp01((t - start) / dur);
export const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const easeOut = (x) => 1 - Math.pow(1 - x, 3);
export const easeOutBack = (x) => { const c = 1.4; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
