// Terrain flyover: a landscape made on the graphics card from layered value noise, scrolling under the camera, drawn
// as a night-time topographic map: shaded hills, lakes, and contour lines every 2 m with a brighter line every 10 m.
// Contour width comes from fwidth, so the lines stay crisp at any distance. Made here (15 Dec 2026).
import * as THREE from 'three';

const NOISE = `
  float hash2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 6; i++) { s += a * vnoise(p); p = p * 2.03 + vec2(17.0, 9.0); a *= 0.5; } return s; }
  float ground(vec2 xz) { vec2 p = (xz + vec2(0.0, -uOff)) * 0.018; float h = fbm(p); return pow(h, 1.8) * 70.0 - 9.0; }
`;

export default function build(api) {
  const { scene, camera, still } = api;
  const bg = new THREE.Color(0x0b1220);
  scene.background = bg;
  camera.far = 600;
  const uniforms = {
    uOff: { value: 0 }, uBg: { value: bg }, uLight: { value: new THREE.Vector3(-0.5, 0.7, -0.4).normalize() },
    uLow: { value: new THREE.Color(0x1d3a4a) }, uHigh: { value: new THREE.Color(0xc9b28a) }, uLine: { value: new THREE.Color(0xffb35c) },
    uWater: { value: new THREE.Color(0x0f2c45) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `uniform float uOff; varying float vH; varying vec3 vN; varying float vDist;
      ${NOISE}
      void main() {
        vec3 p = position;
        float h = ground(p.xz), e = 0.8;
        vec3 n = normalize(vec3(ground(p.xz - vec2(e, 0.0)) - ground(p.xz + vec2(e, 0.0)), 2.0 * e, ground(p.xz - vec2(0.0, e)) - ground(p.xz + vec2(0.0, e))));
        vH = h;
        p.y = max(h, 0.0);
        vN = h > 0.0 ? n : vec3(0.0, 1.0, 0.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform vec3 uBg, uLight, uLow, uHigh, uLine, uWater; varying float vH; varying vec3 vN; varying float vDist;
      float contour(float h, float step, float width) { float c = h / step; float d = abs(fract(c - 0.5) - 0.5) / fwidth(c); return 1.0 - min(d / width, 1.0); }
      void main() {
        float light = 0.25 + 0.75 * max(dot(normalize(vN), uLight), 0.0);
        vec3 col = mix(uLow, uHigh, smoothstep(0.0, 45.0, vH)) * light;
        if (vH > 0.0) {
          col = mix(col, uLine * 0.8, contour(vH, 2.0, 0.9) * 0.45);
          col = mix(col, uLine * 1.3, contour(vH, 10.0, 1.4) * 0.9);
        } else {
          col = mix(uWater, uLine * 0.35, contour(vH, 2.0, 0.8) * 0.25);   // faint depth lines under the lakes
        }
        col = mix(col, uBg, smoothstep(120.0, 330.0, vDist));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const geo = new THREE.PlaneGeometry(520, 520, 320, 320).rotateX(-Math.PI / 2);
  const land = new THREE.Mesh(geo, mat);
  land.position.z = -150;
  land.frustumCulled = false;   // heights are set in the shader, so the box three.js keeps is wrong
  scene.add(land);
  return (dt, t) => {
    const time = still ? 30 : t + 30;
    uniforms.uOff.value = time * 7;
    camera.position.set(Math.sin(time * 0.08) * 18 + api.pointer.x * 8, 58 + api.pointer.y * 6, 70);
    camera.lookAt(Math.sin(time * 0.08 + 0.6) * 10, 0, -60);
  };
}
