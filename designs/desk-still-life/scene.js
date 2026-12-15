// Desk still life: a calm corner of a desk at night. An angled lamp throws soft shadows across a mug, a stack of books,
// a pencil, a notebook, a glass paperweight and a potted plant, with dust drifting in the light. Everything is made
// from three.js primitives, lathes and extrusions. Made here (15 Dec 2026); objects are generic.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { studioEnvironment } from '../../kit/kit.js';
import { redraw, rng } from '../_lib/fx.js';

export default function build(api) {
  const { scene, camera, renderer, palette, still } = api;
  const rnd = rng(31);
  scene.background = new THREE.Color(0x1a1714);
  camera.far = 100;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  studioEnvironment(renderer).then((env) => { scene.environment = env; if (still) redraw(api); });
  scene.environmentIntensity = 0.25;
  scene.add(new THREE.HemisphereLight(0x6f7a8c, 0x2a2018, 0.35));
  const std = (color, roughness = 0.6, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const add = (mesh, x, y, z) => { mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh); return mesh; };

  const desk = add(new THREE.Mesh(new RoundedBoxGeometry(9, 0.3, 5, 3, 0.05), std(0x8a5a36, 0.45)), 0, -0.15, 0);
  desk.castShadow = false;
  const wall = add(new THREE.Mesh(new THREE.PlaneGeometry(20, 10), std(0x3a342e, 0.95)), 0, 4.5, -2.6);
  wall.castShadow = false;

  // lamp: weighted base, two arms, a shade with the spotlight inside it
  const metal = std(palette.accent, 0.35, 0.6), steel = std(0xb8bcc2, 0.3, 0.9);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.18, 48), metal), -2.8, 0.09, -1.2);
  const arm = (a, b, r = 0.05) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 16), steel);
    m.position.addVectors(A, B).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    m.castShadow = true;
    scene.add(m);
  };
  const j1 = [-2.8, 0.18, -1.2], j2 = [-2.3, 2.4, -1.5], head = [-1.0, 3.0, -0.9];
  arm(j1, j2); arm(j2, head);
  [j2, head].forEach((p) => add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 8), metal), ...p));
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.8, 48, 1, true), std(palette.accent, 0.4, 0.4, { side: THREE.DoubleSide }));
  shade.position.set(-0.75, 2.75, -0.75);
  shade.lookAt(0.6, -0.5, 0.3);
  shade.rotateX(-Math.PI / 2);
  shade.castShadow = true;
  scene.add(shade);
  const bulb = add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 10), new THREE.MeshBasicMaterial({ color: 0xfff1d6 })), -0.7, 2.62, -0.7);
  bulb.castShadow = false;
  const spot = new THREE.SpotLight(0xffd9a3, 60, 14, 0.75, 0.6, 1.6);
  spot.position.set(-0.7, 2.6, -0.7);
  spot.target.position.set(0.8, 0, 0.5);
  spot.castShadow = true;
  spot.shadow.mapSize.set(2048, 2048);
  spot.shadow.radius = 6;
  spot.shadow.bias = -0.0004;
  scene.add(spot, spot.target);

  // mug: a lathe profile with a lip, plus a torus handle
  const mugProfile = [[0, 0], [0.42, 0], [0.45, 0.04], [0.45, 0.9], [0.41, 0.92], [0.41, 0.1], [0, 0.1]].map(([x, y]) => new THREE.Vector2(x, y));
  const mug = add(new THREE.Mesh(new THREE.LatheGeometry(mugProfile, 64), std(0xece6da, 0.3)), 1.4, 0, 0.6);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 16, 32, Math.PI * 1.2), std(0xece6da, 0.3));
  handle.position.set(0.45, 0.47, 0);
  handle.rotation.z = -Math.PI * 0.6;
  handle.castShadow = true;
  mug.add(handle);
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.41, 48), std(0x3b2314, 0.15));
  coffee.rotation.x = -Math.PI / 2;
  coffee.position.y = 0.78;
  mug.add(coffee);

  // books: a stack with paper edges showing
  let y = 0;
  [[2.4, 0.32, 1.7, 0x2f4a5e, 0.05], [2.2, 0.26, 1.6, 0x8c3b2e, -0.08], [2.0, 0.22, 1.5, 0xc9a64a, 0.12]].forEach(([w, h, d, col, rot]) => {
    const book = new THREE.Group();
    const cover = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.02), std(col, 0.7));
    const pages = new THREE.Mesh(new THREE.BoxGeometry(w - 0.06, h - 0.06, d - 0.02), std(0xf1e9d8, 0.9));
    pages.position.x = 0.03;
    [cover, pages].forEach((m) => { m.castShadow = true; m.receiveShadow = true; book.add(m); });
    book.position.set(2.6, y + h / 2, -1.0);
    book.rotation.y = rot;
    scene.add(book);
    y += h;
  });

  // notebook, pencil and a glass paperweight
  const note = add(new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.05, 2.4), std(0xf5efe3, 0.9)), -0.2, 0.025, 1.0);
  note.rotation.y = 0.2;
  const pencil = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.5, 6), std(0xf2b33d, 0.5));
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.18, 6), std(0xe7cfa4, 0.8));
  tip.position.y = -0.84;
  const rubber = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.12, 12), std(0xd9706a, 0.8));
  rubber.position.y = 0.81;
  [body, tip, rubber].forEach((m) => { m.castShadow = true; pencil.add(m); });
  pencil.rotation.set(Math.PI / 2, 0, 1.1);
  pencil.position.set(0.1, 0.1, 1.1);
  scene.add(pencil);
  add(new THREE.Mesh(new THREE.SphereGeometry(0.35, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.62), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, roughness: 0.02, thickness: 0.6, ior: 1.5, dispersion: 1.5 })), 0.9, 0.0, 1.9);

  // plant: a pot and a spray of leaves made from flattened spheres
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.34, 0.75, 40), std(0xb8613f, 0.85)), -3.4, 0.375, 0.9);
  const leaves = new THREE.Group();
  leaves.position.set(-3.4, 0.72, 0.9);
  const leafGeo = new THREE.SphereGeometry(1, 16, 8).scale(0.12, 0.02, 0.45).translate(0, 0, 0.42);
  const leafMat = std(0x4f7d45, 0.6, 0, { side: THREE.DoubleSide });
  for (let i = 0; i < 16; i++) {
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.rotation.set(-0.5 - rnd() * 0.7, i * 2.4, 0);
    leaf.scale.setScalar(0.8 + rnd() * 0.5);
    leaf.castShadow = true;
    leaves.add(leaf);
  }
  scene.add(leaves);

  // dust in the light
  const dustCount = 400, dust = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) dust.set([-0.6 + rnd() * 2.2, rnd() * 2.6, -0.8 + rnd() * 2], i * 3);
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dust, 3));
  const motes = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xffe3b8, size: 0.018, transparent: true, opacity: 0.7, depthWrite: false }));
  scene.add(motes);

  return (dt, t) => {
    const time = still ? 0 : t;
    motes.position.y = Math.sin(time * 0.1) * 0.15;
    motes.rotation.y = time * 0.02;
    leaves.rotation.z = Math.sin(time * 0.6) * 0.02;
    const ang = 0.35 + Math.sin(time * 0.05) * 0.15 + api.pointer.x * 0.15;
    camera.position.set(Math.sin(ang) * 9, 4.4 + api.pointer.y * 0.6, Math.cos(ang) * 9);
    camera.lookAt(0, 0.8, 0);
  };
}
