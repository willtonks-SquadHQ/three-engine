// A triangular glass prism with strong dispersion in front of a striped backdrop, so the colour fringes show.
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
  group.rotation.y = 0.7;   // turn the backdrop to face the viewer's camera
  const back = stripes(THREE, palette, 3.4, 2);
  back.position.set(0, 1, -0.7);
  group.add(back);
  const prism = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.5, 3), new THREE.MeshPhysicalMaterial({
    color: 0xffffff, transmission: 1, roughness: 0, ior: 1.7, thickness: 1.2, dispersion: 6, metalness: 0, flatShading: true,
  }));
  prism.position.y = 0.95;   // stands upright, a triangular column
  group.add(prism);
  return { object: group, frame: (dt, t) => { prism.rotation.y = Math.sin(t * 0.5) * 0.6; } };
}
