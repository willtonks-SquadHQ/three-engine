// Letters set round a ring: each letter is its own TextGeometry, spaced by its measured width.
import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import fontUrl from 'asset:fonts/droid-sans/droid_sans_bold.typeface.json';

export default async function build({ palette }) {
  const font = await new FontLoader().loadAsync(fontUrl);
  const text = 'ROUND AND ROUND IT GOES · ';
  const size = 0.32, gap = 0.04;
  const letters = [...text].map((ch) => {
    if (ch === ' ') return { width: size * 0.4 };
    const g = new TextGeometry(ch, { font, size, depth: 0.08, curveSegments: 6, bevelEnabled: false });
    g.computeBoundingBox();
    const width = g.boundingBox.max.x - g.boundingBox.min.x;
    g.translate(-g.boundingBox.min.x - width / 2, 0, 0);
    return { g, width };
  });
  const total = letters.reduce((s, l) => s + l.width + gap, 0);
  const radius = total / (Math.PI * 2);
  const ring = new THREE.Group();
  const materials = [new THREE.MeshStandardMaterial({ color: palette.paper, roughness: 0.4 }), new THREE.MeshStandardMaterial({ color: palette.accent, roughness: 0.4 })];
  let along = 0;
  letters.forEach(({ g, width }) => {
    const mid = along + width / 2;
    along += width + gap;
    if (!g) return;
    const a = -(mid / total) * Math.PI * 2;                     // clockwise, reading from the outside
    const letter = new THREE.Mesh(g, materials);
    letter.position.set(Math.sin(a) * -radius, 0, Math.cos(a) * radius);
    letter.rotation.y = a;
    ring.add(letter);
  });
  const band = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.06, 0.02, 8, 128), new THREE.MeshStandardMaterial({ color: palette.accent2 }));
  band.rotation.x = Math.PI / 2;
  band.position.y = -0.08;
  ring.add(band);
  return { object: ring, frame: (dt) => { ring.rotation.y += dt * 0.3; } };
}
