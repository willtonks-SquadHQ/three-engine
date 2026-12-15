// Corrugated roof sheets: the classic sine profile extruded to length, three sheets lapped one corrugation on battens.
// Typical profile: 76 mm pitch, 16 mm deep, 762 mm cover (a guide only). Sheet thickness is exaggerated to read on screen.
import * as THREE from 'three';
import { materials, box } from '../_lib/parts.js';

const P = { pitch: 0.076, depth: 0.016, corrugations: 11, length: 2.4, thick: 0.002, sheets: 3, battenAt: 0.9 };

function profile() {
  const s = new THREE.Shape(), n = P.corrugations * 24, w = P.corrugations * P.pitch;
  const y = (x) => (P.depth / 2) * Math.cos((2 * Math.PI * x) / P.pitch);
  s.moveTo(0, y(0));
  for (let i = 1; i <= n; i++) { const x = (w * i) / n; s.lineTo(x, y(x)); }
  for (let i = n; i >= 0; i--) { const x = (w * i) / n; s.lineTo(x, y(x) - P.thick); }
  s.closePath();
  return { shape: s, width: w };
}

export default function build({ palette }) {
  const m = materials(palette), g = new THREE.Group();
  const { shape, width } = profile();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: P.length, bevelEnabled: false, curveSegments: 1 });
  geo.computeVertexNormals();
  const cover = width - P.pitch;                 // each sheet laps the last by one corrugation
  for (let i = 0; i < P.sheets; i++) {
    const sheet = new THREE.Mesh(geo, i === 1 ? m.sheetGrey : m.sheet);
    sheet.position.set(i * cover, 0.075 + P.depth / 2 + i * 0.0005, 0);
    g.add(sheet);
  }
  // battens under the sheets, across the corrugations
  [0.3, 0.3 + P.battenAt, 0.3 + 2 * P.battenAt].forEach((z) => g.add(box(P.sheets * cover + P.pitch + 0.2, 0.07, 0.035, m.timber, (P.sheets * cover + P.pitch) / 2, 0.035, z)));
  return g;
}
