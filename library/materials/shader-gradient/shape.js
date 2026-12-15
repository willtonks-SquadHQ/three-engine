// ShaderMaterial: flowing noise bands between two palette colours, with a soft rim; time passed in as a uniform.
import * as THREE from 'three';

const vertexShader = `
varying vec3 vPos;
varying vec3 vNormal;
varying vec3 vView;
void main() {
  vPos = position;
  vNormal = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vView = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;

const fragmentShader = `
uniform float uTime;
uniform vec3 uA;
uniform vec3 uB;
varying vec3 vPos;
varying vec3 vNormal;
varying vec3 vView;
float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
void main() {
  vec3 p = vPos * 1.8 + vec3(0.0, uTime * 0.25, 0.0);
  float n = noise(p) * 0.6 + noise(p * 2.1) * 0.3 + noise(p * 4.3) * 0.1;
  float bands = smoothstep(0.35, 0.65, fract(n * 3.0));
  vec3 colour = mix(uA, uB, bands);
  float rim = pow(1.0 - max(dot(vNormal, vView), 0.0), 3.0);
  gl_FragColor = vec4(colour + rim * 0.35, 1.0);
  #include <colorspace_fragment>
}`;

export default function build({ palette }) {
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uA: { value: palette.accent.clone() }, uB: { value: palette.accent2.clone() } },
    vertexShader, fragmentShader,
  });
  const mesh = new THREE.Mesh(new THREE.TorusKnotGeometry(0.9, 0.32, 240, 40), material);
  return { object: mesh, frame: (dt, t) => { material.uniforms.uTime.value = t; mesh.rotation.y += dt * 0.15; } };
}
