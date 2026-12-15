// CurveExtras: six named curves as tubes in a 3 x 2 grid.
import * as THREE from 'three';
import * as Extras from 'three/addons/curves/CurveExtras.js';

export default function build({ palette }) {
  const list = [
    [new Extras.GrannyKnot(), palette.accent], [new Extras.TrefoilKnot(1), palette.accent2], [new Extras.CinquefoilKnot(1), palette.paper],
    [new Extras.FigureEightPolynomialKnot(1), palette.metal], [new Extras.HeartCurve(1), palette.accent], [new Extras.VivianiCurve(1), palette.accent2],
  ];
  const group = new THREE.Group();
  list.forEach(([curve, colour], i) => {
    const g = new THREE.TubeGeometry(curve, 400, 1, 12, true);
    g.computeBoundingSphere();
    const s = 0.75 / g.boundingSphere.radius;                    // every knot the same size
    g.scale(s, s, s);
    const radiusFix = 0.06 / s;                                    // tube thickness after scaling
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 400, radiusFix, 12, true).scale(s, s, s),
      new THREE.MeshStandardMaterial({ color: colour, roughness: 0.35 }));
    g.dispose();
    tube.geometry.computeBoundingSphere();
    tube.position.copy(tube.geometry.boundingSphere.center).multiplyScalar(-1);
    const holder = new THREE.Group();
    holder.add(tube);
    holder.position.set((i % 3 - 1) * 1.8, (i < 3 ? 1 : 0) * 1.8, 0);
    group.add(holder);
  });
  return { object: group, frame: (dt) => group.children.forEach((h, i) => { h.rotation.y += dt * (0.2 + i * 0.03); }) };
}
