// Scene kit: the parts every three.js scene on a web page needs and usually gets wrong.
// Written for three.js r187 (see ../../references/gotchas.md). A scene imports mount and cssColour from this file.
import * as THREE from 'three';

const probe = document.createElement('span');

// A brand colour from the page's CSS variables, as a THREE.Color. Works for any CSS colour the browser understands.
export function cssColour(name, target = new THREE.Color()) {
  probe.style.color = 'var(' + name + ')';
  document.body.appendChild(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  const n = (value.match(/-?[\d.]+(?:e-?\d+)?/g) || [0, 0, 0]).map(Number);
  // "rgb(18, 36, 28)" is 0 to 255; "color(srgb 0.07 0.14 0.11)" is 0 to 1. Both are sRGB.
  const scale = value.indexOf('color(') === 0 ? 1 : 1 / 255;
  return target.setRGB(n[0] * scale, n[1] * scale, n[2] * scale, THREE.SRGBColorSpace);
}

// mount(host, build): host is an element holding a <canvas>; build(api) sets the scene up and may return frame(dt, t).
export function mount(host, build) {
  const canvas = host.querySelector('canvas');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (err) {
    host.classList.add('is-flat');   // no WebGL: the page's CSS shows a flat backdrop
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  const timer = new THREE.Timer();   // THREE.Clock is deprecated in r187
  timer.connect(document);           // stops time while the tab is hidden, so there is no jump on return
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const api = { THREE, renderer, scene, camera, host, still, pointer: new THREE.Vector2(), onResize: [], onTheme: [], render: null };
  // build may return frame(dt, t) or a Promise of it (a scene that loads assets first); draw nothing moving till it settles.
  let frame = null;
  const built = build(api);
  if (built && typeof built.then === 'function') {
    api.ready = built.then((f) => { frame = f || null; if (!running) draw(0); });
  } else {
    frame = built || null;
    api.ready = api.ready || Promise.resolve();   // a design may set its own while it loads assets
  }
  let running = false, visible = true;

  function draw(dt) {
    if (frame) frame(dt, timer.getElapsed());
    if (api.render) api.render(); else renderer.render(scene, camera);
  }
  function tick(stamp) { timer.update(stamp); draw(timer.getDelta()); }
  function start() { if (!running && !still && visible && !document.hidden) { running = true; renderer.setAnimationLoop(tick); } }
  function stopLoop() { running = false; renderer.setAnimationLoop(null); }
  function resize() {
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight);
    renderer.setSize(w, h, false);   // false: leave the canvas's CSS size to the stylesheet
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    api.onResize.forEach((fn) => fn(w, h));
    if (!running) draw(0);
  }

  // Redraw once when something arrives late (an environment map, a model) while the loop is stopped,
  // e.g. the single still frame under reduced motion.
  api.redraw = () => { if (!running) draw(0); };

  new ResizeObserver(resize).observe(host);
  new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; if (visible) start(); else stopLoop(); }).observe(host);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopLoop(); else start(); });
  host.addEventListener('pointermove', (e) => {
    const box = host.getBoundingClientRect();
    api.pointer.set(((e.clientX - box.left) / box.width) * 2 - 1, -(((e.clientY - box.top) / box.height) * 2 - 1));
  });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stopLoop(); });
  canvas.addEventListener('webglcontextrestored', () => { resize(); start(); });
  // When the page changes its colours (a mode toggle), let the scene re-read them.
  new MutationObserver(() => { api.onTheme.forEach((fn) => fn()); if (!running) draw(0); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-mode', 'data-theme'] });

  resize();
  start();
  return {
    api,
    dispose() {
      stopLoop();
      timer.dispose();
      disposeObject(scene);   // geometry, materials and their textures
      renderer.dispose();
    },
  };
}

// ---- Added for 07-three-engine (15 Dec 2026) -------------------------------------------------------------

// A soft studio light that needs no file: three.js's RoomEnvironment baked through PMREM. Use as scene.environment.
export async function studioEnvironment(renderer, blur = 0.04) {
  const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
  const pmrem = new THREE.PMREMGenerator(renderer);
  const texture = pmrem.fromScene(new RoomEnvironment(), blur).texture;
  pmrem.dispose();
  return texture;
}

// Load a .glb packed in with `import url from 'asset:models/<name>/<file>.glb'`. Resolves to the glTF result
// ({ scene, animations, … }). The data: URL works offline because nothing is fetched from a server.
export async function loadGLB(url) {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  return new GLTFLoader().loadAsync(url);
}

// A colour texture packed in with `import url from 'asset:textures/…'`: sRGB, repeat-wrapped, sharp at angles.
export async function loadColourTexture(url, renderer, repeat = 1) {
  const tex = await new THREE.TextureLoader().loadAsync(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  if (renderer) tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

// A data texture (normal, roughness, AO): left linear, as three.js expects for anything that is not a colour.
export async function loadDataTexture(url, repeat = 1) {
  const tex = await new THREE.TextureLoader().loadAsync(url);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}

// An .hdr sky packed in with `import url from 'asset:hdri/…'`, ready for scene.environment and scene.background.
export async function loadHDR(url, renderer) {
  const { HDRLoader } = await import('three/addons/loaders/HDRLoader.js');
  const hdr = await new HDRLoader().loadAsync(url);
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(hdr).texture;
  pmrem.dispose();
  return { env, background: hdr };
}

// Free the GPU memory an object holds (geometry, materials, their textures). Call before dropping it.
export function disposeObject(root) {
  root.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    [].concat(o.material || []).forEach((m) => {
      Object.values(m).forEach((v) => { if (v && v.isTexture) v.dispose(); });
      m.dispose();
    });
  });
}
