// Knotted ribbon: a flat band swept along a (3,5) torus knot that twists as it goes, coloured along its length by a
// three-stop gradient. Built by hand from the curve's Frenet frames, so the band can be made flat and twisted.
import * as THREE from 'three';

const P = { p: 3, q: 5, R: 1.6, r: 0.6, width: 0.42, thick: 0.03, twists: 4, steps: 900 };

export default function build({ palette, still }) {
  const curve = new THREE.Curve();
  curve.getPoint = (u, v = new THREE.Vector3()) => {
    const t = u * Math.PI * 2, rr = P.R + P.r * Math.cos(P.q * t);
    return v.set(rr * Math.cos(P.p * t), P.r * Math.sin(P.q * t), rr * Math.sin(P.p * t));
  };
  const frames = curve.computeFrenetFrames(P.steps, true);
  const pts = curve.getSpacedPoints(P.steps);
  const pos = [], col = [], idx = [];
  const stops = [palette.accent, palette.accent2, palette.paper], c = new THREE.Color();
  const corner = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let i = 0; i <= P.steps; i++) {
    const k = i / P.steps, ang = k * Math.PI * 2 * P.twists;
    const N = frames.normals[i % P.steps], B = frames.binormals[i % P.steps];
    const across = N.clone().multiplyScalar(Math.cos(ang)).addScaledVector(B, Math.sin(ang));
    const up = N.clone().multiplyScalar(-Math.sin(ang)).addScaledVector(B, Math.cos(ang));
    const seg = k * 3, a = Math.floor(seg) % 3;
    c.copy(stops[a]).lerp(stops[(a + 1) % 3], seg - Math.floor(seg));
    corner.forEach(([x, y]) => {
      const v = pts[i].clone().addScaledVector(across, (x * P.width) / 2).addScaledVector(up, (y * P.thick) / 2);
      pos.push(v.x, v.y, v.z);
      col.push(c.r, c.g, c.b);
    });
  }
  for (let i = 0; i < P.steps; i++) for (let s = 0; s < 4; s++) {
    const a = i * 4 + s, b = i * 4 + ((s + 1) % 4), c2 = a + 4, d = b + 4;
    idx.push(a, c2, b, b, c2, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.8, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  return { object: mesh, frame: (dt, t) => { if (!still) { mesh.rotation.y = t * 0.25; mesh.rotation.x = Math.sin(t * 0.3) * 0.2; } }, dispose: () => { geo.dispose(); mat.dispose(); } };
}
