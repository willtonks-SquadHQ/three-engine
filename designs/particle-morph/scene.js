// Particle morph: 30,000 points that hold one shape, then swirl into the next: a sphere, a torus knot sampled with
// MeshSurfaceSampler, and a spiral galaxy. Every point's three homes sit in attributes, so all the movement happens in
// the vertex shader and the processor does nothing per frame. Made here (15 Dec 2026).
import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { addBloom, rng } from '../_lib/fx.js';

const N = 30000, CYCLE = 7;   // seconds per shape

export default function build(api) {
  const { scene, camera, renderer, palette, still } = api;
  scene.background = new THREE.Color(0x07080d);
  camera.position.set(0, 0.6, 8.5);
  camera.lookAt(0, 0, 0);
  const rnd = rng(17);
  const A = new Float32Array(N * 3), B = new Float32Array(N * 3), C = new Float32Array(N * 3), R = new Float32Array(N);
  const golden = Math.PI * (3 - Math.sqrt(5));
  const sampler = new MeshSurfaceSampler(new THREE.Mesh(new THREE.TorusKnotGeometry(1.5, 0.48, 300, 40, 2, 3))).build();
  const v = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = golden * i, s = 2.4 * (0.97 + rnd() * 0.06);
    A.set([Math.cos(th) * r * s, y * s, Math.sin(th) * r * s], i * 3);
    sampler.sample(v);
    B.set([v.x, v.y, v.z], i * 3);
    const arm = i % 3, d = rnd() ** 0.6 * 3.4, ang = arm * (Math.PI * 2 / 3) + d * 1.6 + (rnd() - 0.5) * 0.5 / (0.4 + d);
    C.set([Math.cos(ang) * d, (rnd() - 0.5) * 0.25 * (1.2 - d / 3.4), Math.sin(ang) * d], i * 3);
    R[i] = rnd();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(A, 3));
  geo.setAttribute('aB', new THREE.BufferAttribute(B, 3));
  geo.setAttribute('aC', new THREE.BufferAttribute(C, 3));
  geo.setAttribute('aRand', new THREE.BufferAttribute(R, 1));
  const uniforms = {
    uPhase: { value: 1.05 }, uTime: { value: 0 }, uScale: { value: renderer.getPixelRatio() * 58 },
    c0: { value: palette.accent.clone() }, c1: { value: palette.accent2.clone() }, c2: { value: new THREE.Color(0xf4efe6) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uPhase, uTime, uScale; uniform vec3 c0, c1, c2;
      attribute vec3 aB; attribute vec3 aC; attribute float aRand; varying vec3 vCol; varying float vFade;
      void main() {
        float seg = mod(uPhase, 3.0), f = fract(seg);
        vec3 p0 = position, p1 = aB, k0 = c0, k1 = c1;
        if (seg >= 1.0 && seg < 2.0) { p0 = aB; p1 = aC; k0 = c1; k1 = c2; }
        else if (seg >= 2.0) { p0 = aC; p1 = position; k0 = c2; k1 = c0; }
        float m = smoothstep(0.0, 1.0, clamp((f - 0.68 - aRand * 0.14) / 0.18, 0.0, 1.0));
        vec3 p = mix(p0, p1, m);
        float swirl = sin(m * 3.14159);
        float a = swirl * (1.5 + aRand * 2.0);
        p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
        p += normalize(p + 0.001) * swirl * (aRand - 0.2) * 1.2;
        p += 0.025 * vec3(sin(uTime * 0.9 + aRand * 40.0), cos(uTime * 0.7 + aRand * 25.0), sin(uTime * 0.8 + aRand * 13.0));
        vCol = mix(k0, k1, m);
        vFade = 0.55 + 0.45 * aRand;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uScale * (0.35 + aRand * 0.65) / -mv.z;
      }`,
    fragmentShader: `varying vec3 vCol; varying float vFade;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d) * vFade * 0.65;
        gl_FragColor = vec4(vCol * a, a);
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(geo, mat);
  scene.add(points);
  addBloom(api, 0.45, 0.35, 0.3);
  return (dt, t) => {
    const time = still ? 0 : t;
    uniforms.uTime.value = time;
    uniforms.uPhase.value = 1.05 + time / CYCLE;   // starts on the knot
    points.rotation.y = time * 0.12 + api.pointer.x * 0.4;
    points.rotation.x = 0.35 + api.pointer.y * 0.2;
  };
}
