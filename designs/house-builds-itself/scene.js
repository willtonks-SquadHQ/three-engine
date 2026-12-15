// A house that builds itself, on a loop: the slab pours, wall studs rise one after another and the top plates land,
// trusses drop in, battens slide across, roof sheets slide down, weatherboards go on row by row, then the windows and
// door. It holds, sinks into the ground and starts again. Typical sizes (a guide only); the house is fictitious.
import * as THREE from 'three';
import { materials, box, spaced } from '../../library/builder/_lib/parts.js';
import { studioEnvironment } from '../../kit/kit.js';
import { finkTruss, slopePoint } from '../_lib/framing.js';
import { skyDome, span, easeOut, easeInOut, redraw } from '../_lib/fx.js';

const P = { L: 9, W: 7, H: 2.4, slab: 0.2, pitch: THREE.MathUtils.degToRad(22.5), overhang: 0.45, studAt: 0.6, trussAt: 0.9, loop: 27 };

export default function build(api) {
  const { scene, camera, renderer, palette, still } = api;
  const m = materials(palette);
  scene.background = new THREE.Color(0xdfe6ec);
  scene.add(skyDome(0xf1e9dd, 0xcfdde8, 0x9fbad0, 300));
  camera.far = 400;
  studioEnvironment(renderer).then((env) => { scene.environment = env; if (still) redraw(api); });
  scene.environmentIntensity = 0.6;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const sun = new THREE.DirectionalLight(0xfff2e0, 2.2);
  sun.position.set(8, 14, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 });
  sun.shadow.radius = 3;
  scene.add(sun);
  const ground = new THREE.Mesh(new THREE.BoxGeometry(80, 10, 80), new THREE.MeshStandardMaterial({ color: 0x8d9a6a, roughness: 1 }));
  ground.position.y = -5;
  ground.receiveShadow = true;
  scene.add(ground);

  const house = new THREE.Group();
  scene.add(house);
  const parts = [];   // { obj, kind, start, dur, base, extra }
  const put = (obj, kind, start, dur, extra = {}) => {
    obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    house.add(obj);
    parts.push({ obj, kind, start, dur, base: obj.position.clone(), extra });
  };
  const { L, W, H } = P, top = P.slab + H, hl = L / 2, hw = W / 2;

  // 1. slab
  put(box(L + 0.3, P.slab, W + 0.3, m.concrete, 0, P.slab / 2, 0), 'grow', 0, 1.4, { h: P.slab });
  // 2. bottom plates, studs in sequence, then top plates landing
  const plateY = P.slab + 0.0225, studH = H - 0.135, studY = P.slab + 0.045 + studH / 2;
  [[L, 0.09, 0, hw - 0.045], [L, 0.09, 0, -hw + 0.045]].forEach(([l, d, x, z]) => put(box(l, 0.045, d, m.timber, x, plateY, z), 'grow', 1.4, 0.5, { h: 0.045 }));
  [[hl - 0.045], [-hl + 0.045]].forEach(([x]) => put(box(0.09, 0.045, W - 0.18, m.timber, x, plateY, 0), 'grow', 1.4, 0.5, { h: 0.045 }));
  const studs = [];
  spaced(-hl + 0.0225, hl - 0.0225, P.studAt).forEach((x) => [-1, 1].forEach((s) => studs.push(box(0.045, studH, 0.09, m.timber, x, studY, s * (hw - 0.045)))));
  spaced(-hw + 0.2, hw - 0.2, P.studAt).forEach((z) => [-1, 1].forEach((s) => studs.push(box(0.09, studH, 0.045, m.timber, s * (hl - 0.045), studY, z))));
  studs.sort((a, b) => Math.atan2(a.position.z, a.position.x) - Math.atan2(b.position.z, b.position.x));   // round the house
  studs.forEach((st, i) => put(st, 'grow', 2.0 + (i / studs.length) * 3.4, 0.5, { h: studH }));
  const plateTop = top - 0.045;
  [[L, 0.09, 0, hw - 0.045], [L, 0.09, 0, -hw + 0.045]].forEach(([l, d, x, z]) => put(box(l, 0.09, d, m.timberDark, x, plateTop, z), 'drop', 5.6, 0.7, { h: 3 }));
  [[hl - 0.045], [-hl + 0.045]].forEach(([x]) => put(box(0.09, 0.09, W - 0.18, m.timberDark, x, plateTop, 0), 'drop', 5.8, 0.7, { h: 3 }));
  // 3. trusses drop in one by one
  const trussXs = spaced(-hl, hl, P.trussAt);
  trussXs.forEach((x, i) => {
    const t = finkTruss(m, W, P.pitch, P.overhang);
    t.rotation.y = -Math.PI / 2;
    t.position.set(x, top + 0.045, -hw);
    put(t, 'drop', 6.8 + i * 0.32, 0.8, { h: 4 });
  });
  // 4. battens slide across, 5. sheets slide down from above the ridge
  const tStart = 6.8 + trussXs.length * 0.32 + 0.4;
  [-1, 1].forEach((side) => [0.04, 0.24, 0.44, 0.64, 0.84, 0.98].forEach((u, k) => {
    const p = slopePoint(u, side, top + 0.045, hw, P.pitch, P.overhang, 0.09);
    const b = box(L + 0.5, 0.035, 0.07, m.timber, 0, p.y, p.z);
    put(b, 'slide', tStart + k * 0.18 + (side > 0 ? 0.08 : 0), 0.6, { v: new THREE.Vector3(L + 4, 0, 0) });
  }));
  const run = hw + P.overhang, slopeLen = run / Math.cos(P.pitch) + 0.05, sheetStart = tStart + 1.6;
  const sheetXs = spaced(-hl - 0.25 + 0.38, hl + 0.25 - 0.38, 0.76);
  [-1, 1].forEach((side) => sheetXs.forEach((x, k) => {
    const mid = slopePoint(0.5, side, top + 0.045, hw, P.pitch, P.overhang, 0.09 + 0.035 + 0.02);
    const sh = box(0.78, 0.025, slopeLen, side > 0 ? m.sheet : m.sheet, x, mid.y, mid.z);
    sh.rotation.x = side * P.pitch;
    put(sh, 'slide', sheetStart + k * 0.14 + (side > 0 ? 0.07 : 0), 0.6, { v: new THREE.Vector3(0, Math.sin(P.pitch), -side * Math.cos(P.pitch)).multiplyScalar(5) });
  }));
  const ridgeY = slopePoint(1, 1, top + 0.045, hw, P.pitch, P.overhang, 0.09 + 0.035 + 0.05).y;
  put(box(L + 0.6, 0.06, 0.32, m.sheetGrey, 0, ridgeY, 0), 'drop', sheetStart + sheetXs.length * 0.14 + 0.6, 0.6, { h: 2 });
  // 6. weatherboards row by row on all four walls, then gable infill, windows and door
  const clad = sheetStart + sheetXs.length * 0.14 + 1.3, rows = 8, rowH = H / rows;
  for (let r = 0; r < rows; r++) {
    const y = P.slab + rowH * (r + 0.5);
    [[L + 0.04, 0.025, 0, hw + 0.012], [L + 0.04, 0.025, 0, -hw - 0.012], [0.025, W, hl + 0.012, 0], [0.025, W, -hl - 0.012, 0]].forEach(([w, d, x, z]) => {
      put(box(w, rowH * 1.04, d, m.cladding, x, y, z), 'grow', clad + r * 0.28, 0.4, { h: rowH });
    });
  }
  const rise = hw * Math.tan(P.pitch), tri = new THREE.Shape([new THREE.Vector2(-hw, 0), new THREE.Vector2(hw, 0), new THREE.Vector2(0, rise)]);
  const gableGeo = new THREE.ExtrudeGeometry(tri, { depth: 0.025, bevelEnabled: false });
  [-1, 1].forEach((s) => {
    const g = new THREE.Mesh(gableGeo, m.cladding);
    g.rotation.y = Math.PI / 2;
    g.position.set(s * (hl + 0.012) - 0.0125, top, 0);
    put(g, 'grow', clad + rows * 0.28, 0.5, { h: 0 });
  });
  const pop = clad + rows * 0.28 + 0.6;
  const glass = new THREE.MeshStandardMaterial({ color: 0x2c3e50, roughness: 0.1, metalness: 0.6 });
  const frame = new THREE.MeshStandardMaterial({ color: 0xf5f3ee, roughness: 0.5 });
  [[-2.6, 1.6, 1.5, 1.2], [2.4, 1.6, 2.1, 1.2], [-0.2, 1.25, 0.9, 2.1]].forEach(([x, cy, w, h], k) => {
    const win = new THREE.Group();
    win.add(box(w + 0.12, h + 0.12, 0.04, frame, 0, 0, 0), box(w, h, 0.05, k === 2 ? m.hardwood : glass, 0, 0, 0.01));
    win.position.set(x, P.slab + cy, hw + 0.03);
    put(win, 'pop', pop + k * 0.2, 0.45);
  });
  [[-1.5, 1.6, 1.8, 1.2], [1.8, 1.6, 1.2, 1.2]].forEach(([z, cy, w, h], k) => {
    const win = new THREE.Group();
    win.add(box(0.04, h + 0.12, w + 0.12, frame, 0, 0, 0), box(0.05, h, w, glass, 0.01, 0, 0));
    win.position.set(hl + 0.03, P.slab + cy, z);
    put(win, 'pop', pop + 0.6 + k * 0.2, 0.45);
  });

  const v = new THREE.Vector3();
  const apply = (T) => {
    parts.forEach((p) => {
      const e = span(T, p.start, p.dur), o = p.obj;
      o.visible = e > 0;
      if (!o.visible) return;
      if (p.kind === 'grow') { o.scale.y = Math.max(easeOut(e), 0.001); o.position.y = p.base.y - (p.extra.h / 2) * (1 - easeOut(e)); }
      else if (p.kind === 'drop') { o.position.y = p.base.y + p.extra.h * (1 - easeOut(e)); }
      else if (p.kind === 'slide') { o.position.copy(p.base).addScaledVector(v.copy(p.extra.v), -(1 - easeOut(e)) * (p.extra.v.x ? 1 : -1)); }
      else if (p.kind === 'pop') { o.scale.setScalar(Math.max(easeOut(e), 0.001)); }
    });
    house.position.y = -easeInOut(span(T, P.loop - 3, 2.4)) * 7;   // sinks into the ground before the loop restarts
  };
  return (dt, t) => {
    const T = still ? P.loop - 5 : (t + 11) % P.loop;
    apply(T);
    const ang = 0.7 + (still ? 0 : t) * 0.05 + api.pointer.x * 0.3;
    camera.position.set(Math.sin(ang) * 17, 8.5 + api.pointer.y * 1.5, Math.cos(ang) * 17);
    camera.lookAt(0, 1.6, 0);
  };
}
