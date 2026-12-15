// Roof framing explainer: on top of a walled house, trusses drop onto the top plates one at a time at 600 centres,
// steel speed-brace straps go on, battens slide across, roof sheets slide down alternating sides and the ridge capping
// lands. It holds, then winds itself back off and starts again. Typical sizes (a guide only); the house is fictitious.
import * as THREE from 'three';
import { materials, box, spaced, stick3d } from '../../library/builder/_lib/parts.js';
import { studioEnvironment } from '../../kit/kit.js';
import { finkTruss, slopePoint } from '../_lib/framing.js';
import { span, easeOut, easeInOut, redraw } from '../_lib/fx.js';

const P = { L: 8.4, W: 6.6, H: 2.4, pitch: THREE.MathUtils.degToRad(22.5), overhang: 0.45, trussAt: 0.6, loop: 21 };

export default function build(api) {
  const { scene, camera, renderer, palette, still } = api;
  const m = materials(palette);
  scene.background = palette.stage.clone();
  camera.far = 200;
  studioEnvironment(renderer).then((env) => { scene.environment = env; if (still) redraw(api); });
  scene.environmentIntensity = 0.75;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const sun = new THREE.DirectionalLight(0xfff4e6, 2);
  sun.position.set(6, 14, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 });
  sun.shadow.radius = 3;
  scene.add(sun);

  const { L, W, H } = P, hl = L / 2, hw = W / 2, slab = 0.2, top = slab + H;
  const shadowy = (o) => { o.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); scene.add(o); return o; };
  shadowy(box(L + 3, slab, W + 3, m.concrete, 0, slab / 2, 0));
  // walls as plain clad boxes, open at the top so the plates read
  [[L, 0.2, 0, hw - 0.1], [L, 0.2, 0, -hw + 0.1], [0.2, W - 0.4, hl - 0.1, 0], [0.2, W - 0.4, -hl + 0.1, 0]]
    .forEach(([w, d, x, z]) => shadowy(box(w, H - 0.09, d, m.cladding, x, slab + (H - 0.09) / 2, z)));
  [[L, 0.09, 0, hw - 0.045], [L, 0.09, 0, -hw + 0.045], [0.09, W, hl - 0.045, 0], [0.09, W, -hl + 0.045, 0]]
    .forEach(([w, d, x, z]) => shadowy(box(w, 0.09, d, m.timberDark, x, top - 0.045, z)));

  const parts = [];
  const put = (obj, kind, start, dur, extra = {}) => { shadowy(obj); parts.push({ obj, kind, start, dur, base: obj.position.clone(), extra }); };
  const xs = spaced(-hl, hl, P.trussAt);
  xs.forEach((x, i) => {
    const t = finkTruss(m, W, P.pitch, P.overhang);
    t.rotation.y = -Math.PI / 2;
    t.position.set(x, top + 0.045, -hw);
    put(t, 'drop', 0.6 + i * 0.38, 0.75, { h: 3.5 });
  });
  let T0 = 0.6 + xs.length * 0.38 + 0.4;
  // speed-brace straps: a diagonal across the top chords on each slope
  [-1, 1].forEach((side, k) => {
    const a = slopePoint(0.08, side, top + 0.045, hw, P.pitch, P.overhang, 0.1), b = slopePoint(0.92, side, top + 0.045, hw, P.pitch, P.overhang, 0.1);
    a.x = -hl + 0.2; b.x = hl - 0.2;
    put(stick3d(a, b, 0.032, 0.004, m.galv), 'pop', T0 + k * 0.3, 0.5);
  });
  T0 += 1.0;
  const battenUs = [0.03, 0.2, 0.37, 0.54, 0.71, 0.88, 0.99];
  [-1, 1].forEach((side) => battenUs.forEach((u, k) => {
    const p = slopePoint(u, side, top + 0.045, hw, P.pitch, P.overhang, 0.09);
    put(box(L + 0.6, 0.035, 0.07, m.timber, 0, p.y, p.z), 'slide', T0 + k * 0.16 + (side > 0 ? 0.08 : 0), 0.55, { v: new THREE.Vector3(-(L + 5), 0, 0) });
  }));
  T0 += battenUs.length * 0.16 + 0.7;
  const run = hw + P.overhang, slopeLen = run / Math.cos(P.pitch) + 0.05;
  const sheetXs = spaced(-hl - 0.3 + 0.38, hl + 0.3 - 0.38, 0.76);
  sheetXs.forEach((x, k) => [-1, 1].forEach((side) => {
    const mid = slopePoint(0.5, side, top + 0.045, hw, P.pitch, P.overhang, 0.09 + 0.035 + 0.02);
    const sh = box(0.78, 0.025, slopeLen, m.sheet, x, mid.y, mid.z);
    sh.rotation.x = side * P.pitch;
    put(sh, 'slide', T0 + k * 0.28 + (side > 0 ? 0.14 : 0), 0.55, { v: new THREE.Vector3(0, Math.sin(P.pitch), -side * Math.cos(P.pitch)).multiplyScalar(-4) });
  }));
  T0 += sheetXs.length * 0.28 + 0.5;
  const ridgeY = slopePoint(1, 1, top + 0.045, hw, P.pitch, P.overhang, 0.09 + 0.035 + 0.05).y;
  put(box(L + 0.7, 0.06, 0.34, m.sheetGrey, 0, ridgeY, 0), 'drop', T0, 0.6, { h: 2 });
  const BUILT = T0 + 0.7;

  const v = new THREE.Vector3();
  const apply = (T) => {
    parts.forEach((p) => {
      const e = easeOut(span(T, p.start, p.dur)), o = p.obj;
      o.visible = e > 0;
      if (!o.visible) return;
      if (p.kind === 'drop') o.position.y = p.base.y + p.extra.h * (1 - e);
      else if (p.kind === 'slide') o.position.copy(p.base).addScaledVector(v.copy(p.extra.v), 1 - e);
      else if (p.kind === 'pop') o.scale.setScalar(Math.max(e, 0.001));
    });
  };
  return (dt, t) => {
    // build, hold, then wind back quickly to the walls and go again
    const time = (t + 3) % P.loop;
    const T = still ? 13 : time < BUILT + 3 ? time : BUILT * (1 - easeInOut(span(time, BUILT + 3, P.loop - BUILT - 3.6)));
    apply(T);
    const ang = 0.9 + (still ? 0 : t) * 0.04 + api.pointer.x * 0.3;
    camera.position.set(Math.sin(ang) * 14, 9 + api.pointer.y * 1.5, Math.cos(ang) * 14);
    camera.lookAt(0, 2.4, 0);
  };
}
