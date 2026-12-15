// Four counter wheels. Each digit geometry is built once and reused; a wheel turns over when its digit changes.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import fontUrl from 'asset:fonts/droid-sans-mono/droid_sans_mono_regular.typeface.json';

export default async function build({ palette, still }) {
  const font = await new FontLoader().loadAsync(fontUrl);
  const digits = [...'0123456789'].map((d) => {
    const g = new TextGeometry(d, { font, size: 0.6, depth: 0.04, curveSegments: 8, bevelEnabled: false });
    g.center();
    return g;
  });
  const ink = new THREE.MeshStandardMaterial({ color: palette.paper, roughness: 0.4 });
  const tile = new THREE.MeshStandardMaterial({ color: palette.ink, roughness: 0.55 });
  const group = new THREE.Group();
  const wheels = [];
  for (let i = 0; i < 4; i++) {
    const wheel = new THREE.Group();
    wheel.position.set((i - 1.5) * 0.82, 0.5, 0);
    // two faces on the wheel: the one showing (front) and the next one (top), a quarter turn apart
    const faces = [0, 1].map((k) => {
      const face = new THREE.Group();
      face.add(new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.9, 0.06, 4, 0.05), tile));
      const digit = new THREE.Mesh(digits[0], ink);
      digit.position.z = 0.05;
      face.add(digit);
      face.position.set(0, k === 0 ? 0 : 0.45, k === 0 ? 0.45 : 0);
      face.rotation.x = k === 0 ? 0 : -Math.PI / 2;
      wheel.add(face);
      face.visible = k === 0;                                       // the next face shows only while turning
      return digit;
    });
    group.add(wheel);
    wheels.push({ wheel, faces, value: 0, turn: 1 });
  }
  const accent = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.04, 0.04), new THREE.MeshStandardMaterial({ color: palette.accent }));
  accent.position.set(0, 0.02, 0.45);
  group.add(accent);
  const show = (n, k) => {
    const s = String(n).padStart(4, '0');
    wheels.forEach((w, i) => {
      const d = Number(s[i]);
      if (d !== w.value) { w.faces[1].geometry = digits[d]; w.faces[1].parent.visible = true; w.value = d; w.turn = 0; }
      w.turn = Math.min(1, w.turn + k);
      if (w.turn < 1) {
        w.wheel.rotation.x = easeOut(w.turn) * Math.PI / 2;             // tips the top face round to the front
      } else {
        w.faces[0].geometry = digits[d];                                 // turn done: front shows the new digit, wheel back to rest
        w.wheel.rotation.x = 0;
        w.faces[1].parent.visible = false;
      }
    });
  };
  const easeOut = (x) => 1 - Math.pow(1 - x, 3);
  let count = 2026;
  show(count, 1);
  let wait = 0;
  return {
    object: group,
    frame: (dt) => {
      if (still) return;
      wait += dt;
      if (wait > 0.9) { wait = 0; count = (count + 1) % 10000; }
      show(count, dt * 3);
    },
  };
}
