// Aurora over water: one sky function in GLSL (gradient, stars, a mountain ridge and curtains of aurora marched
// through 18 layers) drawn on the sky dome, and the same function read back by the lake with a reflected, rippled
// view ray and a Fresnel term. No textures, no reflection render. Made here (15 Dec 2026).
import * as THREE from 'three';
import { addBloom } from '../_lib/fx.js';

const SKY = `
  uniform float uTime;
  float h21(vec2 p) { p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y); }
  float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vn(p); p *= 2.1; a *= 0.5; } return s; }
  vec3 sky(vec3 d) {
    float y = d.y;
    vec3 col = mix(vec3(0.012, 0.03, 0.05), vec3(0.002, 0.004, 0.012), smoothstep(0.0, 0.5, y));
    // stars
    vec3 q = floor(d * 220.0);
    float s = h21(q.xy + q.z * 17.0);
    col += step(0.996, s) * (0.5 + 0.5 * sin(uTime * 2.0 + s * 300.0)) * smoothstep(0.05, 0.3, y) * vec3(0.9, 0.95, 1.0);
    // aurora: curtains along a wandering line, built up through layers of height
    vec3 aur = vec3(0.0);
    if (y > 0.02) {
      for (int i = 0; i < 18; i++) {
        float fi = float(i), h = 1.0 + fi * 0.09;
        vec2 p = d.xz / y * h * 0.35;
        float line = p.y + 3.5 - sin(p.x * 0.45 + uTime * 0.07) * 0.9 - fbm(vec2(p.x * 0.35, uTime * 0.03)) * 1.6;
        float band = exp(-abs(line) * 9.0);
        float r0 = vn(vec2(p.x * 16.0 + fbm(p * 0.5) * 4.0, uTime * 0.2));
        float rays = 0.15 + 1.4 * r0 * r0;
        vec3 tint = mix(vec3(0.1, 1.0, 0.55), vec3(0.55, 0.25, 0.9), fi / 18.0);
        aur += tint * band * rays * pow(1.0 - fi / 18.0, 1.5) * 0.13;
      }
      aur *= smoothstep(0.02, 0.18, y);
    }
    col += aur;
    // mountain ridge on the horizon
    float ang = atan(d.z, d.x);
    float ridge = 0.015 + fbm(vec2(ang * 3.0, 1.0)) * 0.09 * (0.6 + 0.4 * sin(ang * 2.0 + 1.0));
    col = mix(col, vec3(0.008, 0.012, 0.02), smoothstep(ridge + 0.003, ridge - 0.003, y));
    return col;
  }
`;

export default function build(api) {
  const { scene, camera, still } = api;
  scene.background = new THREE.Color(0x010204);
  camera.far = 600;
  const uTime = { value: 0 };
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uTime },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `${SKY} varying vec3 vDir;
      void main() { gl_FragColor = vec4(sky(normalize(vDir)), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 64, 32), skyMat);
  scene.add(dome);
  const waterMat = new THREE.ShaderMaterial({
    uniforms: { uTime },
    vertexShader: 'varying vec3 vWp; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `${SKY} varying vec3 vWp;
      void main() {
        vec3 view = normalize(vWp - cameraPosition);
        vec2 p = vWp.xz * 0.35;
        vec2 slope = vec2(fbm(p + vec2(uTime * 0.12, 0.0)) - fbm(p + vec2(0.4 + uTime * 0.12, 0.0)), fbm(p + vec2(0.0, uTime * 0.09)) - fbm(p + vec2(0.0, 0.4 + uTime * 0.09)));
        float dist = length(vWp.xz - cameraPosition.xz);
        vec3 n = normalize(vec3(slope.x * 0.35, 1.0, slope.y * 0.35) * vec3(1.0, 1.0 + dist * 0.02, 1.0));
        vec3 r = reflect(view, n);
        r.y = abs(r.y);
        float fres = 0.04 + 0.96 * pow(1.0 - max(dot(-view, n), 0.0), 5.0);
        vec3 col = vec3(0.004, 0.012, 0.02) + sky(normalize(r)) * (0.18 + 0.82 * fres);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(800, 800).rotateX(-Math.PI / 2), waterMat);
  scene.add(water);
  addBloom(api, 0.4, 0.3, 0.4);
  return (dt, t) => {
    const time = still ? 25 : t + 25;
    uTime.value = time;
    camera.position.set(0, 2.2, 0);
    camera.lookAt(Math.sin(time * 0.02) * 6 + api.pointer.x * 4, 3.4 + api.pointer.y * 1.5, -20);
  };
}
