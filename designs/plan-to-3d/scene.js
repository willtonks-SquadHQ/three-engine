// Plan to 3D: a floor plan draws itself on a sheet, wall by wall, with door swings and window lines; then the camera
// tips from plan view into perspective while the walls rise out of the plan, glazing and doors in place. It holds,
// folds back down to the plan, rubs out and draws again. The plan is fictitious; sizes are typical, not engineered.
import * as THREE from 'three';
import { materials } from '../../library/builder/_lib/parts.js';
import { studioEnvironment } from '../../kit/kit.js';
import { span, easeOut, easeInOut, redraw } from '../_lib/fx.js';

const H = 2.7;
const WALLS = [   // a, b in metres; t thickness; openings measured along the wall from a
  { a: [-6, -4.5], b: [6, -4.5], t: 0.25, open: [{ at: 1.5, w: 2.4, sill: 0.9 }, { at: 7.5, w: 1.8, sill: 0.9 }] },
  { a: [6, -4.5], b: [6, 4.5], t: 0.25, open: [{ at: 2.2, w: 1.5, sill: 0.9 }, { at: 6.0, w: 1.2, sill: 1.2 }] },
  { a: [6, 4.5], b: [-6, 4.5], t: 0.25, open: [{ at: 1.2, w: 3.0, sill: 0 }, { at: 6.6, w: 0.92, sill: 0, door: true }, { at: 9.0, w: 1.8, sill: 0.9 }] },
  { a: [-6, 4.5], b: [-6, -4.5], t: 0.25, open: [{ at: 3.0, w: 2.4, sill: 0.9 }] },
  { a: [1, -4.5], b: [1, 4.5], t: 0.11, open: [{ at: 1.6, w: 0.82, sill: 0, door: true }, { at: 6.2, w: 0.82, sill: 0, door: true }] },
  { a: [-6, 0.5], b: [1, 0.5], t: 0.11, open: [{ at: 4.6, w: 0.82, sill: 0, door: true }] },
  { a: [1, -1.2], b: [6, -1.2], t: 0.11, open: [{ at: 0.6, w: 0.82, sill: 0, door: true }] },
];

export default function build(api) {
  const { scene, camera, renderer, palette, still } = api;
  const m = materials(palette);
  scene.background = palette.stage.clone();
  camera.far = 200;
  studioEnvironment(renderer).then((env) => { scene.environment = env; if (still) redraw(api); });
  scene.environmentIntensity = 0.7;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const sun = new THREE.DirectionalLight(0xffffff, 1.8);
  sun.position.set(-6, 14, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10 });
  sun.shadow.radius = 3;
  scene.add(sun);

  const sheet = new THREE.Mesh(new THREE.BoxGeometry(17, 0.04, 13), new THREE.MeshStandardMaterial({ color: 0xf6f3ec, roughness: 0.95 }));
  sheet.position.y = -0.02;
  sheet.receiveShadow = true;
  scene.add(sheet);
  const grid = new THREE.GridHelper(16, 32, 0xc9d3dc, 0xdde3e8);
  grid.position.y = 0.002;
  grid.scale.z = 0.75;   // GridHelper is square; squash it to the sheet
  scene.add(grid);

  const ink = new THREE.MeshBasicMaterial({ color: 0x1f2630 });
  const thin = new THREE.MeshBasicMaterial({ color: 0x3d6d99 });
  const plan = [], marks = [];
  const walls = new THREE.Group();
  scene.add(walls);
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xcfe3ee, roughness: 0.05, transmission: 0.8, thickness: 0.02, transparent: true, opacity: 0.55 });
  const totalLen = WALLS.reduce((s, w) => s + Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), 0);
  let drawn = 0;
  WALLS.forEach((w) => {
    const len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), ang = -Math.atan2(w.b[1] - w.a[1], w.b[0] - w.a[0]);
    const holder = new THREE.Group();
    holder.position.set(w.a[0], 0, w.a[1]);
    holder.rotation.y = ang;
    walls.add(holder);
    const planHolder = holder.clone();
    scene.add(planHolder);
    // solid runs between openings: inked on the plan, and a wall piece in 3D
    const cuts = [0, ...w.open.flatMap((o) => [o.at, o.at + o.w]), len];
    const piece = (x0, x1, y0, y1) => {
      const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, w.t).translate((x1 - x0) / 2, (y1 - y0) / 2, 0);
      const mesh = new THREE.Mesh(g, m.plaster);
      mesh.position.set(x0, y0, 0);
      mesh.castShadow = true; mesh.receiveShadow = true;
      holder.add(mesh);
    };
    for (let k = 0; k < cuts.length; k += 2) {
      const x0 = cuts[k], x1 = cuts[k + 1];
      if (x1 - x0 < 0.01) continue;
      piece(x0, x1, 0, H);
      const g = new THREE.BoxGeometry(x1 - x0, 0.012, w.t).translate((x1 - x0) / 2, 0.006, 0);
      const line = new THREE.Mesh(g, ink);
      line.position.x = x0;
      planHolder.add(line);
      plan.push({ obj: line, start: 0.3 + ((drawn + x0) / totalLen) * 4.2, dur: Math.max(0.15, ((x1 - x0) / totalLen) * 4.2) });
    }
    w.open.forEach((o) => {
      const head = 2.1;
      piece(o.at, o.at + o.w, head, H);
      if (o.sill > 0) {
        piece(o.at, o.at + o.w, 0, o.sill);
        const pane = new THREE.Mesh(new THREE.BoxGeometry(o.w, head - o.sill, 0.02), glass);
        pane.position.set(o.at + o.w / 2, o.sill + (head - o.sill) / 2, 0);
        holder.add(pane);
        [-0.04, 0.04].forEach((dz) => {   // window drawn as two thin lines in the opening
          const l = new THREE.Mesh(new THREE.BoxGeometry(o.w, 0.012, 0.02), thin);
          l.position.set(o.at + o.w / 2, 0.006, dz);
          planHolder.add(l);
          marks.push(l);
        });
      } else if (o.door) {
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(o.w - 0.04, head - 0.02, 0.04), m.hardwood);
        leaf.geometry.translate((o.w - 0.04) / 2, (head - 0.02) / 2, 0);
        leaf.position.set(o.at + 0.02, 0, 0);
        leaf.rotation.y = -0.9;   // standing ajar
        leaf.castShadow = true;
        holder.add(leaf);
        const swing = new THREE.Mesh(new THREE.RingGeometry(o.w - 0.03, o.w, 32, 1, 0, Math.PI / 2), thin);
        swing.rotation.x = -Math.PI / 2;
        swing.position.set(o.at, 0.007, 0);
        planHolder.add(swing);
        const leafLine = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.012, o.w), thin);
        leafLine.position.set(o.at, 0.006, -o.w / 2);
        planHolder.add(leafLine);
        marks.push(swing, leafLine);
      } else {   // a wide opening for sliding glass doors
        const pane = new THREE.Mesh(new THREE.BoxGeometry(o.w, head, 0.03), glass);
        pane.position.set(o.at + o.w / 2, head / 2, 0);
        holder.add(pane);
        const l = new THREE.Mesh(new THREE.BoxGeometry(o.w, 0.012, 0.03), thin);
        l.position.set(o.at + o.w / 2, 0.006, 0);
        planHolder.add(l);
        marks.push(l);
      }
    });
    drawn += len;
  });

  const top = new THREE.Vector3(0, 21, 0.01), persp = new THREE.Vector3(11.5, 12.5, 15), cam = new THREE.Vector3(), look = new THREE.Vector3();
  const apply = (T) => {
    const erase = span(T, 16.2, 1.2);
    plan.forEach((p) => {
      const e = easeOut(span(T, p.start, p.dur)) * (1 - erase);
      p.obj.visible = e > 0.001;
      p.obj.scale.x = Math.max(e, 0.001);
    });
    const mk = span(T, 4.4, 0.8) * (1 - erase);
    marks.forEach((o) => { o.visible = mk > 0.001; o.scale.setScalar(Math.max(mk, 0.001)); });
    const rise = easeInOut(span(T, 6.0, 3.0)) * (1 - easeInOut(span(T, 13.6, 2.2)));
    walls.visible = rise > 0.002;
    walls.scale.y = Math.max(rise, 0.002);
    const tilt = easeInOut(span(T, 5.2, 3.6)) * (1 - easeInOut(span(T, 14.2, 2.4)));
    cam.lerpVectors(top, persp, tilt);
    look.set(0, tilt * 0.8, 0);
    return { cam, look };
  };
  return (dt, t) => {
    const T = still ? 11 : (t + 5) % 18;
    apply(T);
    camera.position.copy(cam);
    camera.position.x += api.pointer.x * 1.2;
    camera.position.y += api.pointer.y * 0.8;
    camera.lookAt(look);
  };
}
