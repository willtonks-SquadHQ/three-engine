// Light bulbs: emissive filament, glass bulb and an additive sprite halo that flickers gently.
import * as THREE from 'three';

function halo(THREE, colour) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  const rgb = colour.clone().convertLinearToSRGB();
  const s = `${Math.round(rgb.r * 255)},${Math.round(rgb.g * 255)},${Math.round(rgb.b * 255)}`;
  grad.addColorStop(0, `rgba(${s},0.9)`); grad.addColorStop(0.25, `rgba(${s},0.35)`); grad.addColorStop(1, `rgba(${s},0)`);
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
}

export default function build({ palette, still }) {
  const group = new THREE.Group();
  const glows = [];
  [palette.accent, palette.paper, palette.accent2].forEach((colour, i) => {
    const bulb = new THREE.Group();
    bulb.position.set((i - 1) * 1.1, 0, 0);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.3, 32), new THREE.MeshStandardMaterial({ color: palette.metal, metalness: 1, roughness: 0.4 }));
    base.position.y = 0.15;
    const glass = new THREE.Mesh(new THREE.SphereGeometry(0.34, 48, 24), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, roughness: 0.05, thickness: 0.05 }));
    glass.position.y = 0.6;
    const coil = new THREE.Mesh(new THREE.TorusKnotGeometry(0.08, 0.012, 100, 6, 2, 7), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: colour, emissiveIntensity: 3 }));
    coil.position.y = 0.6;
    const sprite = new THREE.Sprite(halo(THREE, colour));
    sprite.scale.setScalar(1.3);
    sprite.position.y = 0.6;
    bulb.add(base, glass, coil, sprite);
    group.add(bulb);
    glows.push(sprite);
  });
  return { object: group, frame: (dt, t) => { if (!still) glows.forEach((s, i) => { s.material.opacity = 0.85 + Math.sin(t * 7 + i * 2) * 0.08 + Math.sin(t * 13 + i) * 0.05; }); } };
}
