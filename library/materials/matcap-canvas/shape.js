// Three matcaps painted on canvases (base gradient, rim light, highlight) on the same shape.
import * as THREE from 'three';

function matcap(THREE, base, rim, light) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const hex = (x) => '#' + x.getHexString();
  let grad = g.createRadialGradient(100, 90, 10, 128, 128, 128);
  grad.addColorStop(0, hex(light)); grad.addColorStop(0.45, hex(base)); grad.addColorStop(0.9, hex(base.clone().multiplyScalar(0.25))); grad.addColorStop(1, hex(rim));
  g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
  grad = g.createRadialGradient(92, 80, 0, 92, 80, 34);
  grad.addColorStop(0, 'rgba(255,255,255,0.95)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function build({ palette }) {
  const group = new THREE.Group();
  const shape = new THREE.TorusKnotGeometry(0.42, 0.15, 200, 32, 3, 2);
  [[palette.accent, palette.accent2], [palette.accent2, palette.accent], [palette.metal, palette.paper]].forEach(([base, rim], i) => {
    const mesh = new THREE.Mesh(shape, new THREE.MeshMatcapMaterial({ matcap: matcap(THREE, base, rim, palette.paper) }));
    mesh.position.set((i - 1) * 1.35, 0.6, 0);
    group.add(mesh);
  });
  return { object: group, frame: (dt) => group.children.forEach((c) => { c.rotation.y += dt * 0.3; }) };
}
