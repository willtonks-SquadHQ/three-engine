// Shape viewer: shows one library shape on a soft studio floor with orbit controls.
// Used by every library page (one shape) and by the studio page (switch between many).
// A shape module's default export is build(ctx) and returns an Object3D, or { object, frame(dt, t), dispose() },
// or a Promise of either. ctx: { THREE, scene, camera, renderer, palette, still, environment }.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { cssColour, studioEnvironment, disposeObject } from './kit.js';

const AZIMUTH = THREE.MathUtils.degToRad(35), ELEVATION = THREE.MathUtils.degToRad(24);

export class Viewer {
  constructor(host) {
    this.host = host;
    this.canvas = host.querySelector('canvas');
    this.thumb = location.hash === '#thumb';
    this.still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, preserveDrawingBuffer: this.thumb });
    } catch (err) {
      host.classList.add('is-flat');
      throw err;
    }
    const r = this.renderer;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.toneMapping = THREE.NeutralToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;   // PCFSoftShadowMap warns in r187

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.01, 500);
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.autoRotate = !this.still && !this.thumb;
    this.controls.autoRotateSpeed = 0.8;
    this.timer = new THREE.Timer();
    this.timer.connect(document);

    this.key = new THREE.DirectionalLight(0xffffff, 2.2);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    this.key.shadow.bias = -0.0004;
    this.key.shadow.normalBias = 0.02;
    this.scene.add(this.key, this.key.target);
    this.floor = new THREE.Mesh(new THREE.CircleGeometry(1, 96), new THREE.ShadowMaterial({ opacity: 0.22 }));
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.receiveShadow = true;
    this.scene.add(this.floor);

    this.palette = {};
    this.readColours();
    new MutationObserver(() => this.readColours())
      .observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-mode', 'data-theme'] });
    new ResizeObserver(() => this.resize()).observe(host);
    this.ready = studioEnvironment(r).then((env) => { this.scene.environment = env; this.environment = env; });
    this.resize();
    // Draw only while the canvas is on screen and the tab is visible; recover from a lost WebGL context.
    this.visible = true;
    const loop = () => r.setAnimationLoop(this.visible && !document.hidden ? (stamp) => this.tick(stamp) : null);
    new IntersectionObserver((e) => { this.visible = e[0].isIntersecting; loop(); }).observe(host);
    document.addEventListener('visibilitychange', loop);
    this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); r.setAnimationLoop(null); });
    this.canvas.addEventListener('webglcontextrestored', loop);
    loop();
  }

  // The page's CSS variables feed the stage and the palette shapes are asked to use.
  readColours() {
    ['stage', 'ink', 'accent', 'accent-2', 'paper', 'metal', 'glass'].forEach((name) => {
      this.palette[name.replace('-2', '2')] = cssColour('--' + name);
    });
    // A shape that set its own backdrop (an HDRI sky texture) keeps it; only a plain colour follows the page.
    if (!this.scene.background || this.scene.background.isColor) this.scene.background = this.palette.stage;
  }

  resize() {
    const w = Math.max(1, this.host.clientWidth), h = Math.max(1, this.host.clientHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  async show(build, meta = {}) {
    await this.ready;
    this.clear();
    const ctx = { THREE, scene: this.scene, camera: this.camera, renderer: this.renderer, palette: this.palette,
      still: this.still, environment: this.environment, meta };
    let made = await build(ctx);
    if (made && made.isObject3D) made = { object: made };
    if (!made || !made.object) throw new Error('shape ' + (meta.id || '') + ' returned no object');
    this.current = made;
    const obj = made.object;
    obj.traverse((o) => { if (o.isMesh) { o.castShadow = meta.shadows !== false; o.receiveShadow = true; } });
    this.scene.add(obj);
    this.frame(meta);
    this.applyWire();
    return made;
  }

  // Sit the shape on the floor, centred, and back the camera off until all of it is in view.
  frame(meta) {
    const obj = this.current.object;
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    if (box.isEmpty()) return;
    const centre = box.getCenter(new THREE.Vector3());
    if (meta.float) obj.position.sub(new THREE.Vector3(centre.x, centre.y - (box.max.y - box.min.y) / 2 - 0.0001, centre.z));
    else obj.position.sub(new THREE.Vector3(centre.x, box.min.y, centre.z));
    obj.updateMatrixWorld(true);
    box.setFromObject(obj);
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const radius = Math.max(sphere.radius, 1e-3);
    this.radius = radius;
    this.target = sphere.center.clone();
    const fov = THREE.MathUtils.degToRad(this.camera.fov);
    const hfov = 2 * Math.atan(Math.tan(fov / 2) * this.camera.aspect);
    const dist = (radius * (meta.zoom || 1.15)) / Math.sin(Math.min(fov, hfov) / 2);
    this.home = new THREE.Vector3(
      Math.sin(AZIMUTH) * Math.cos(ELEVATION), Math.sin(ELEVATION), Math.cos(AZIMUTH) * Math.cos(ELEVATION)
    ).multiplyScalar(dist).add(this.target);
    this.camera.near = radius / 100;
    this.camera.far = radius * 100;
    this.reset();
    this.floor.scale.setScalar(radius * 3);
    this.floor.position.y = meta.float ? box.min.y - radius * 0.25 : 0;
    const k = this.key;
    k.position.set(radius * 1.6, radius * 3, radius * 1.2).add(this.target);
    k.target.position.copy(this.target);
    const cam = k.shadow.camera;
    cam.left = cam.bottom = -radius * 1.6;
    cam.right = cam.top = radius * 1.6;
    cam.near = radius * 0.5;
    cam.far = radius * 8;
    cam.updateProjectionMatrix();
  }

  reset() {
    if (!this.home) return;
    this.camera.position.copy(this.home);
    this.camera.updateProjectionMatrix();
    this.controls.target.copy(this.target);
    this.controls.update();
  }

  setWire(on) { this.wire = on; this.applyWire(); }

  applyWire() {
    if (!this.current) return;
    this.current.object.traverse((o) => {
      [].concat(o.material || []).forEach((m) => { if ('wireframe' in m) m.wireframe = !!this.wire; });
    });
  }

  clear() {
    if (!this.current) return;
    const { object, dispose } = this.current;
    this.scene.remove(object);
    if (dispose) dispose(); else disposeObject(object);
    this.current = null;
  }

  tick(stamp) {
    this.timer.update(stamp);
    const dt = Math.min(this.timer.getDelta(), 0.1), t = this.timer.getElapsed();
    if (this.current && this.current.frame && !this.still) this.current.frame(dt, t);
    this.controls.update(dt);
    this.renderer.render(this.scene, this.camera);
  }
}

// Wire the viewer page's buttons (data-act) to a viewer.
export function bindButtons(viewer, root = document) {
  root.querySelectorAll('[data-act]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const act = btn.dataset.act;
      if (act === 'rotate') viewer.controls.autoRotate = !viewer.controls.autoRotate;
      if (act === 'wire') viewer.setWire(!viewer.wire);
      if (act === 'reset') viewer.reset();
      if (act === 'light') document.documentElement.classList.toggle('is-light');
      if (btn.hasAttribute('aria-pressed')) {
        const on = act === 'rotate' ? viewer.controls.autoRotate : act === 'wire' ? !!viewer.wire : document.documentElement.classList.contains('is-light');
        btn.setAttribute('aria-pressed', String(on));
      }
    });
  });
}

// One shape on its own page (library pages). Marks the page ready for a thumbnail once a few frames have drawn.
export async function showShape(build, meta) {
  const host = document.querySelector('[data-three-scene]');
  const viewer = new Viewer(host);
  bindButtons(viewer);
  try {
    await viewer.show(build, meta);
  } catch (err) {
    host.classList.add('is-error');
    const note = document.querySelector('[data-error]');
    if (note) note.textContent = 'This shape did not load: ' + err.message;
    throw err;
  }
  requestAnimationFrame(() => requestAnimationFrame(() => { document.documentElement.dataset.ready = '1'; }));
  return viewer;
}
