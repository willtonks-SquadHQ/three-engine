// House massing from a plan: an L-shaped outline in metres, walls extruded with window and door holes cut by
// THREE.Shape holes, glazing in the openings, slab and flat roof from the same outline. Change PLAN to change the house.
import * as THREE from 'three';
import { materials } from '../_lib/parts.js';

const PLAN = [[0, 0], [14, 0], [14, 6], [8, 6], [8, 11], [0, 11]];   // anticlockwise, metres
const OPENINGS = [   // edge index (from point i to i+1), distance along it, width, sill, head
  { edge: 0, at: 1.2, w: 2.4, sill: 0.9, head: 2.4 }, { edge: 0, at: 5.0, w: 1.0, sill: 0, head: 2.2 }, { edge: 0, at: 8.5, w: 4.0, sill: 0, head: 2.4 },
  { edge: 1, at: 1.5, w: 3.0, sill: 0.9, head: 2.4 },
  { edge: 2, at: 1.0, w: 4.0, sill: 0, head: 2.4 },
  { edge: 3, at: 1.0, w: 1.8, sill: 1.2, head: 2.4 }, { edge: 3, at: 3.2, w: 1.2, sill: 0.9, head: 2.4 },
  { edge: 4, at: 2.0, w: 3.0, sill: 0.9, head: 2.4 },
  { edge: 5, at: 3.0, w: 2.4, sill: 0.9, head: 2.4 }, { edge: 5, at: 7.0, w: 1.2, sill: 0.9, head: 2.4 },
];
const P = { wall: 2.7, thick: 0.25, slab: 0.25, roof: 0.3, eaves: 0.6 };

export default function build({ palette }) {
  const m = materials(palette), g = new THREE.Group();
  const outline = new THREE.Shape(PLAN.map(([x, z]) => new THREE.Vector2(x, z)));
  // slab and roof: the plan extruded up, laid flat (shape y becomes world z)
  const flat = (shape, depth, y, mat) => {
    const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }), mat);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.y = y + depth;
    return mesh;
  };
  g.add(flat(outline, P.slab, -P.slab, m.concrete));
  const roofShape = new THREE.Shape(PLAN.map(([x, z]) => new THREE.Vector2(x, z)));
  const roof = flat(roofShape, P.roof, P.wall, m.sheetGrey);
  roof.scale.set(1 + (2 * P.eaves) / 14, 1, 1 + (2 * P.eaves) / 11);   // a simple overhang all round
  roof.position.x -= P.eaves;
  roof.position.z -= P.eaves;
  g.add(roof);
  PLAN.forEach(([x1, z1], i) => {
    const [x2, z2] = PLAN[(i + 1) % PLAN.length];
    const len = Math.hypot(x2 - x1, z2 - z1);
    const s = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(len, 0), new THREE.Vector2(len, P.wall), new THREE.Vector2(0, P.wall)]);
    const glass = [];
    OPENINGS.filter((o) => o.edge === i).forEach((o) => {
      s.holes.push(new THREE.Path([new THREE.Vector2(o.at, o.sill + 0.001), new THREE.Vector2(o.at + o.w, o.sill + 0.001), new THREE.Vector2(o.at + o.w, o.head), new THREE.Vector2(o.at, o.head)]));
      glass.push(o);
    });
    const wall = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: P.thick, bevelEnabled: false }), m.cladding);
    // the wall runs along the edge; the plan winds anticlockwise, so the thickness goes inwards
    const ang = Math.atan2(z2 - z1, x2 - x1);
    const holder = new THREE.Group();
    holder.position.set(x1, 0, z1);
    holder.rotation.y = -ang;
    holder.add(wall);
    glass.forEach((o) => {
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.head - o.sill), m.glass);
      pane.position.set(o.at + o.w / 2, o.sill + (o.head - o.sill) / 2, P.thick / 2);
      holder.add(pane);
    });
    g.add(holder);
  });
  return g;
}
