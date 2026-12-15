// MeshToonMaterial with 2, 3 and 5-step gradient maps built as tiny DataTextures.
import * as THREE from 'three';

function steps(THREE, n) {
  const data = new Uint8Array(n);
  for (let i = 0; i < n; i++) data[i] = Math.round((i / (n - 1)) * 255);
  const tex = new THREE.DataTexture(data, n, 1, THREE.RedFormat);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

export default function build({ palette }) {
  const group = new THREE.Group();
  const shape = new THREE.TorusKnotGeometry(0.4, 0.15, 160, 24);
  [[2, palette.accent], [3, palette.accent2], [5, palette.paper]].forEach(([n, colour], i) => {
    const mesh = new THREE.Mesh(shape, new THREE.MeshToonMaterial({ color: colour, gradientMap: steps(THREE, n) }));
    mesh.position.set((i - 1) * 1.3, 0.6, 0);
    group.add(mesh);
  });
  return { object: group, frame: (dt) => group.children.forEach((c) => { c.rotation.y += dt * 0.3; }) };
}
