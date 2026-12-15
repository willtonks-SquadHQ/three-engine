// Line2 / LineGeometry / LineMaterial: a 3D Lissajous curve drawn 5 px wide, colour fading along its length.
import * as THREE from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

export default function build({ palette }) {
  const positions = [], colours = [];
  const c = new THREE.Color();
  const n = 1200;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI * 2;
    positions.push(Math.sin(3 * t + 0.5) * 1.2, Math.sin(4 * t) * 1.2, Math.sin(5 * t + 1.1) * 1.2);
    c.copy(palette.accent).lerp(palette.accent2, i / n);
    colours.push(c.r, c.g, c.b);
  }
  const geometry = new LineGeometry();
  geometry.setPositions(positions);
  geometry.setColors(colours);
  const line = new Line2(geometry, new LineMaterial({ linewidth: 7, vertexColors: true, worldUnits: false }));
  line.computeLineDistances();
  return { object: line, frame: (dt) => { line.rotation.y += dt * 0.3; } };
}
