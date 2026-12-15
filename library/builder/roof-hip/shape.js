// Hip roof form: four planes, two trapezoids and two triangular hip ends meeting a ridge, over a box house.
// Typical: 22.5 degree pitch, 450 eaves (a guide only). Faces are built as one BufferGeometry from the eaves outline.
import * as THREE from 'three';
import { materials, box } from '../_lib/parts.js';

const P = { length: 11, width: 7, wall: 2.7, pitch: 22.5, eaves: 0.45 };

export default function build({ palette }) {
  const m = materials(palette), g = new THREE.Group();
  const { length: L, width: W, wall: H, eaves: e } = P, tan = Math.tan(THREE.MathUtils.degToRad(P.pitch));
  g.add(box(L, H, W, m.cladding, 0, H / 2, 0));
  const hl = L / 2 + e, hw = W / 2 + e;                 // eaves outline, half sizes
  const y0 = H - e * tan, rise = hw * tan, ridge = hl - hw;
  const v = [
    [-hl, y0, -hw], [hl, y0, -hw], [hl, y0, hw], [-hl, y0, hw],   // eaves corners
    [-ridge, y0 + rise, 0], [ridge, y0 + rise, 0],                  // ridge ends
  ];
  const faces = [[0, 4, 5], [0, 5, 1], [1, 5, 2], [2, 5, 4], [2, 4, 3], [3, 4, 0]];
  const pos = [];
  faces.forEach((f) => f.forEach((i) => pos.push(...v[i])));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  const roof = new THREE.Mesh(geo, m.sheet.clone());
  roof.material.side = THREE.DoubleSide;
  g.add(roof);
  // hip and ridge capping as thin bars along the roof's edges
  const cap = (a, b) => {
    const A = new THREE.Vector3(...v[a]), B = new THREE.Vector3(...v[b]);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, A.distanceTo(B)), m.sheetGrey);
    bar.position.addVectors(A, B).multiplyScalar(0.5).add(new THREE.Vector3(0, 0.03, 0));
    bar.lookAt(B.clone().add(new THREE.Vector3(0, 0.03, 0)));
    g.add(bar);
  };
  [[4, 5], [0, 4], [3, 4], [1, 5], [2, 5]].forEach(([a, b]) => cap(a, b));
  [[0, 1], [1, 2], [2, 3], [3, 0]].forEach(([a, b]) => cap(a, b));   // gutters
  return g;
}
