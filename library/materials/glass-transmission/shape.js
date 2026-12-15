// Three glass spheres with rising thickness in front of stripes; the last one tinted through attenuation.
import * as THREE from 'three';

function stripes(THREE, palette, width = 3.2, height = 2) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 320;
  const g = c.getContext('2d');
  const cols = [palette.accent, palette.paper, palette.accent2, palette.ink].map((x) => '#' + x.getHexString());
  for (let i = 0; i < 16; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(i * 32, 0, 32, 320); }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: tex }));
  return plane;
}

export default function build({ palette }) {
  const group = new THREE.Group();
  group.rotation.y = 0.6;   // turn the backdrop towards the viewer's camera
  const back = stripes(THREE, palette, 4.2, 1.8);
  back.position.set(0, 0.9, -0.9);
  group.add(back);
  [[0.2, null], [1, null], [2.5, palette.accent2]].forEach(([thickness, tint], i) => {
    const material = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, roughness: 0.02, ior: 1.5, thickness, metalness: 0 });
    if (tint) { material.attenuationColor = tint; material.attenuationDistance = 0.8; }
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.55, 64, 32), material);
    ball.position.set((i - 1) * 1.3, 0.55, 0);
    group.add(ball);
  });
  return group;
}
