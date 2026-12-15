// Shared parts for the builder shelf: materials and members in real metres.
// Sizes used across the shelf are typical Australian residential sizes, given as a guide only, not engineering.
import * as THREE from 'three';

// Materials keep realistic colours (timber, concrete, brick) with the page palette for accents.
export function materials(palette = {}) {
  const std = (color, roughness = 0.8, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  return {
    timber: std(0xc79d68, 0.78),
    timberDark: std(0x9c7448, 0.8),
    treated: std(0x8f9a6a, 0.82),          // H4 treated pine has a green tint
    hardwood: std(0x7b4a2d, 0.7),
    steel: std(0xa9aeb5, 0.38, 0.85),
    galv: std(0xc4c9cf, 0.32, 0.9),
    concrete: std(0x9c9992, 0.95),
    concreteCut: std(0x85827b, 1),
    brick: std(0xa5523a, 0.9),
    brickDark: std(0x7e3b2b, 0.9),
    mortar: std(0xd9d2c3, 1),
    sheet: std(palette.accent || 0x4a5a63, 0.45, 0.55),
    sheetGrey: std(0x5b6670, 0.45, 0.6),
    plaster: std(0xeeeae2, 0.9),
    cladding: std(palette.paper || 0xe6e0d4, 0.85),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xbfd9e6, roughness: 0.05, transmission: 0.85, thickness: 0.01, transparent: true, opacity: 0.6 }),
    string: std(palette.accent || 0xff7a3d, 0.6),
    ground: std(0x8b7d66, 1),
    rebar: std(0x7a5a45, 0.6, 0.6),
  };
}

// A box with its centre at (x, y, z). Sizes in metres.
export function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}

// A member in the x-y plane from (x1, y1) to (x2, y2): `depth` across the line in that plane, `thick` along z.
// Exact for planar frames (trusses, wall frames) because it only turns about z.
export function stick2d(x1, y1, x2, y2, depth, thick, mat, z = 0) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const m = new THREE.Mesh(new THREE.BoxGeometry(len, depth, thick), mat);
  m.position.set((x1 + x2) / 2, (y1 + y2) / 2, z);
  m.rotation.z = Math.atan2(dy, dx);
  return m;
}

// A member between two 3D points, w x d in section. The section's d side stays as near vertical as it can.
const Z = new THREE.Vector3(0, 0, 1);
export function stick3d(a, b, w, d, mat) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, d, len), mat);
  m.position.addVectors(a, b).multiplyScalar(0.5);
  dir.normalize();
  if (Math.abs(dir.y) > 0.999) m.quaternion.setFromUnitVectors(Z, dir);   // plumb: lookAt would be undefined
  else m.lookAt(b);
  return m;
}

// A round tube between two points (scaffold tubes, pipes).
const Y = new THREE.Vector3(0, 1, 0);
export function tube(a, b, radius, mat, segments = 12) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, dir.length(), segments), mat);
  m.position.addVectors(a, b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(Y, dir.normalize());
  return m;
}

// Many copies of one box as an InstancedMesh. `list` holds [x, y, z] centres or {p: [x,y,z], r: rotY}.
export function instances(geometry, mat, list) {
  const mesh = new THREE.InstancedMesh(geometry, mat, list.length);
  const o = new THREE.Object3D();
  list.forEach((it, i) => {
    const p = Array.isArray(it) ? it : it.p;
    o.position.set(p[0], p[1], p[2]);
    o.rotation.set(0, Array.isArray(it) ? 0 : (it.r || 0), 0);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  return mesh;
}

// Even spacing: positions from start to end at no more than `centres` apart, both ends included.
export function spaced(start, end, centres) {
  const n = Math.max(1, Math.ceil((end - start) / centres - 1e-6));
  return Array.from({ length: n + 1 }, (_, i) => start + ((end - start) * i) / n);
}
