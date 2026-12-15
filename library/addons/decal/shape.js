// DecalGeometry: badges drawn on a canvas, projected onto a curved pebble so they bend with its surface.
import * as THREE from 'three';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';

function badge(text, bg, fg) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.beginPath(); g.arc(128, 128, 120, 0, Math.PI * 2); g.fill();
  g.strokeStyle = fg; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 96, 0, Math.PI * 2); g.stroke();
  g.fillStyle = fg; g.font = 'bold 92px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 134);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function build({ palette }) {
  const pebble = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.MeshStandardMaterial({ color: palette.paper, roughness: 0.7 }));
  pebble.scale.set(1.4, 0.8, 1);
  pebble.updateMatrixWorld(true);
  const hex = (c) => '#' + c.getHexString();
  const spots = [[new THREE.Vector3(0, 0.55, 0.75), 'A', palette.accent], [new THREE.Vector3(0.95, 0.3, 0.55), 'B', palette.accent2], [new THREE.Vector3(-0.95, 0.35, 0.5), 'C', palette.ink]];
  const group = new THREE.Group();
  group.add(pebble);
  spots.forEach(([p, label, colour]) => {
    const target = p.clone().normalize();
    target.multiply(new THREE.Vector3(1.4, 0.8, 1));          // a point on the squashed sphere
    const normal = p.clone().normalize();
    const orientation = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal));
    const decal = new THREE.Mesh(new DecalGeometry(pebble, target, orientation, new THREE.Vector3(0.6, 0.6, 0.6)),
      new THREE.MeshStandardMaterial({ map: badge(label, hex(colour), '#ffffff'), transparent: true, polygonOffset: true, polygonOffsetFactor: -4, roughness: 0.5 }));
    group.add(decal);
  });
  return { object: group, frame: (dt) => { group.rotation.y += dt * 0.2; } };
}
