// Superformula solid: Gielis' superformula in two directions makes a sphere-like surface that can be a star, a shell
// or a flower. The parameters drift slowly between two settings so the solid keeps changing shape.
import * as THREE from 'three';

const A = { m: 7, n1: 0.2, n2: 1.7, n3: 1.7 }, B = { m: 4, n1: 1, n2: 1, n3: 1 };
const SEG = 160;

const sf = (a, p) => {
  const t1 = Math.abs(Math.cos((p.m * a) / 4)) ** p.n2, t2 = Math.abs(Math.sin((p.m * a) / 4)) ** p.n3;
  return Math.pow(t1 + t2, -1 / p.n1);
};

export default function build({ palette, still }) {
  const geo = new THREE.SphereGeometry(1, SEG, SEG / 2);
  const pos = geo.attributes.position, count = pos.count;
  const colours = new Float32Array(count * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  const c1 = palette.accent.clone(), c2 = palette.accent2.clone(), c = new THREE.Color();
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.15 });
  const mesh = new THREE.Mesh(geo, mat);
  const shape = (k) => {
    const p = { m: A.m, n1: A.n1 + (B.n1 - A.n1) * k, n2: A.n2 + (B.n2 - A.n2) * k, n3: A.n3 + (B.n3 - A.n3) * k };
    const q = { m: 3 + k * 3, n1: 0.6 + k, n2: 1.2, n3: 1.2 };
    let lo = Infinity, hi = -Infinity;
    const rad = new Float32Array(count);
    for (let iy = 0; iy <= SEG / 2; iy++) {
      const phi = (iy / (SEG / 2)) * Math.PI - Math.PI / 2, r2 = sf(phi, q);
      for (let ix = 0; ix <= SEG; ix++) {
        const th = (ix / SEG) * 2 * Math.PI - Math.PI, r1 = sf(th, p), i = iy * (SEG + 1) + ix;
        pos.setXYZ(i, r1 * Math.cos(th) * r2 * Math.cos(phi), r2 * Math.sin(phi), r1 * Math.sin(th) * r2 * Math.cos(phi));
        rad[i] = r1 * r2;
        lo = Math.min(lo, rad[i]); hi = Math.max(hi, rad[i]);
      }
    }
    for (let i = 0; i < count; i++) {   // colour by reach: hollows take one colour, tips the other
      c.copy(c2).lerp(c1, (rad[i] - lo) / (hi - lo || 1));
      colours.set([c.r, c.g, c.b], i * 3);
    }
    pos.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
  };
  shape(0);
  return {
    object: mesh,
    frame: (dt, t) => { if (still) return; shape(0.5 - 0.5 * Math.cos(t * 0.35)); mesh.rotation.y = t * 0.2; },
    dispose: () => { geo.dispose(); mat.dispose(); },
  };
}
