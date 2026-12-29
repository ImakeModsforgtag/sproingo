// The secret guinea pig hall, its impossible door, the eye scanner, the shop and the piggy mod menu.
import * as THREE from 'three';
import { DOOR, HALL, SHIFT, inHall, roomBoxes, HALF } from './world.js';
import { joinParts } from './gecko.js';

const $ = id => document.getElementById(id), lam = (color, o) => new THREE.MeshLambertMaterial({ color, ...o });
const ball = (r, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b), box = (x, y, z) => new THREE.BoxGeometry(x, y, z), tube = (a, b, h, s = 14) => new THREE.CylinderGeometry(a, b, h, s);
const put = (g, geo, mat, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.scale.set(...s); m.rotation.set(...r); g.add(m); return m; };
function paint(w, h, fn, rx = 1, ry = 1) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; }
const R = Math.random;
const M = { dark: lam('#22162e'), pink: lam('#ffb3b8'), white: lam('#fff8ec'), wood: lam('#a8683c'), plank: lam('#d99a5b'), carrot: lam('#ff8a2b'), leaf: lam('#5dbb55'), hay: lam('#e8c463', { map: paint(128, 128, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { g.strokeStyle = R() < 0.5 ? '#cfae74' : '#fffbe0'; const x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + R() * 26 - 13, y + R() * 6 - 3); g.stroke(); } }) }), mint: lam('#7cf2c4', { emissive: '#1c6b50' }), metal: lam('#b9c6d8'), gold: lam('#ffd15c', { emissive: '#7a4a00' }) };

// ---- Guinea pigs, drawn from scratch: loaf bodies, petal ears, patchy fur
const COATS = [['#fff4e2', '#c9722e', '#3a2620'], ['#f0c48a', '#fff4e2', '#a65a2a'], ['#5a3d33', '#fff4e2', '#e09a4e'], ['#d8d3dc', '#6b6470', '#fff4e2'], ['#9a83b8', '#6d568f', '#e8dcf5']], furs = [];
const fur = v => furs[v] ??= lam('#fff', { map: paint(256, 128, (g, w, h) => {
  const c = COATS[v]; g.fillStyle = c[0]; g.fillRect(0, 0, w, h);
  [[c[1], 60, 40, 46], [c[2], 170, 70, 40], [c[1], 235, 20, 30]].forEach(([k, x, y, r]) => { g.fillStyle = k; for (const o of [-w, 0, w]) { g.beginPath(); g.ellipse(x + o, y, r, r * 0.9, 0.4, 0, 7); g.fill(); } });
  for (let i = 0; i < 700; i++) { g.strokeStyle = R() < 0.5 ? '#ffffff40' : '#00000022'; const x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y + 5); g.stroke(); } }) });
export function makePig(v = 0) {
  const g = new THREE.Group(), f = fur(v), ear = lam(COATS[v][2]);
  put(g, ball(0.5, 20, 14), f, [0, 0.42, -0.1], [0.8, 0.76, 1.15]); put(g, ball(0.34), f, [0, 0.5, 0.42], [0.95, 0.88, 1.05]); put(g, ball(0.16), M.white, [0, 0.41, 0.7], [1.1, 0.75, 0.8]);
  for (const s of [-1, 1]) {
    put(g, ball(0.15), ear, [s * 0.27, 0.72, 0.32], [1, 0.75, 0.35], [0.3, 0, -s * 0.6]); put(g, ball(0.055, 10, 8), M.dark, [s * 0.24, 0.57, 0.64]); put(g, ball(0.017, 6, 6), M.white, [s * 0.25, 0.59, 0.69]);
    for (const z of [0.25, -0.4]) put(g, ball(0.09, 10, 8), M.pink, [s * 0.22, 0.05, z], [1, 0.6, 1.5]);
  }
  put(g, ball(0.05, 8, 6), M.pink, [0, 0.47, 0.82], [1.2, 0.8, 0.6]); put(g, box(0.055, 0.06, 0.02), M.white, [0, 0.35, 0.815]);
  joinParts(g, 'pig' + v); return g;
}
export function carrot() { const g = new THREE.Group(); put(g, new THREE.ConeGeometry(0.13, 0.55, 10), M.carrot, [0, 0, 0], [1, 1, 1], [Math.PI, 0, 0]); for (let i = 0; i < 3; i++) put(g, ball(0.07, 6, 6), M.leaf, [Math.sin(i * 2.1) * 0.05, 0.38, Math.cos(i * 2.1) * 0.05], [0.5, 2, 0.5]); joinParts(g, 'carrot'); return g; }

// Time-out chair with carrot-vine ropes
export function makeChair() {
  const g = new THREE.Group(); put(g, box(0.9, 0.1, 0.85), M.plank, [0, -0.42, -0.02]); put(g, box(0.9, 0.9, 0.1), M.plank, [0, 0.05, -0.5]); put(g, box(1, 0.16, 0.14), M.wood, [0, 0.55, -0.5]);
  for (const x of [-0.38, 0.38]) for (const z of [-0.4, 0.34]) put(g, box(0.1, 0.24, 0.1), M.wood, [x, -0.54, z]);
  for (const [y, r] of [[-0.22, 0.47], [-0.06, 0.49], [0.1, 0.46]]) put(g, new THREE.TorusGeometry(r, 0.035, 8, 28), M.leaf, [0, y, 0], [1.12, 1, 1], [Math.PI / 2 + 0.06, 0, y]);
  put(g, new THREE.TorusGeometry(0.1, 0.03, 6, 14), M.leaf, [-0.1, -0.03, 0.52], [1.3, 0.8, 1]); put(g, new THREE.TorusGeometry(0.1, 0.03, 6, 14), M.leaf, [0.12, -0.03, 0.52], [1.3, 0.8, 1]);
  joinParts(g, 'chair'); return g;
}
function officer(i) { const g = makePig(i % 4), cap = new THREE.Group(); M.navy ??= lam('#3a5bd0'); put(cap, tube(0.23, 0.19, 0.14), M.navy, [0, 0.86, 0.38]); put(cap, box(0.32, 0.03, 0.18), M.dark, [0, 0.8, 0.58]); put(cap, ball(0.05, 8, 6), M.gold, [0, 0.87, 0.6]); joinParts(cap, 'cap'); g.add(cap); return g; }

// Things a gecko can wear. bit 1 = armor, bit 2 = piggy buddy
export function dress(critter, gear) {
  if (critter.gearOn === gear) return; critter.gearOn = gear; if (critter.wear) critter.head.remove(critter.wear); if (!gear) { critter.wear = null; return; }
  const w = critter.wear = new THREE.Group();
  if (gear & 1) {
    M.quilt ??= lam('#c98a4b', { map: paint(128, 128, (g, a, b) => { g.fillStyle = '#fff'; g.fillRect(0, 0, a, b); g.strokeStyle = '#8b5a2f'; g.lineWidth = 4; for (let i = -128; i < 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.moveTo(i + 128, 0); g.lineTo(i, 128); g.stroke(); } }, 3, 2) });
    const a = new THREE.Group(); put(a, ball(0.45, 20, 14), M.quilt, [0, -0.1, 0], [0.95, 0.82, 0.98]); put(a, new THREE.TorusGeometry(0.4, 0.045, 8, 24), M.gold, [0, -0.24, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
    put(a, new THREE.SphereGeometry(0.25, 16, 8, 0, 6.3, 0, 1.6), M.quilt, [0, 0.57, 0], [0.85, 0.85, 1.2]); put(a, ball(0.09), M.pink, [0, -0.08, 0.43], [1, 0.8, 0.5]);
    for (const s of [-1, 1]) { put(a, ball(0.17), M.quilt, [s * 0.38, 0.06, 0], [1, 0.7, 1]); put(a, ball(0.11), M.pink, [s * 0.15, 0.8, -0.05], [1, 0.8, 0.35], [0, 0, -s * 0.5]); }
    joinParts(a, 'armor'); w.add(a);
  }
  if (gear & 2) { const p = makePig(0); p.scale.setScalar(0.42); p.position.set(0, gear & 1 ? 0.77 : 0.63, -0.02); w.add(p); }
  critter.head.add(w);
}

const ITEMS = [
  { id: 'blaster', name: 'Piggy Popper', price: 60, text: 'Launches bursting hay pigs. Blaster 5 in Sandbox.' },
  { id: 'armor', name: 'Hay Armor', price: 80, text: 'Blocks one tag each round. Half damage in Sandbox.' },
  { id: 'buddy', name: 'Piggy Buddy', price: 40, text: 'A guinea pig rides on your head.' },
  { id: 'snack', name: 'Zoomies Snack', price: 10, text: 'Run faster for 30 seconds.' }
];

export function createPigRoom({ scene, camera, renderer, me, send, feed, big, beep, store, sand, critters, who, nameOf, players }) {
  const P = { open: false, owner: false }, pigs = [], carrots = [], cx = HALL.x;
  let scanT = 0, waitScan = 0, swing = 0, near = null, panel = null, buddyUntil = 0;
  let save; try { save = JSON.parse(store.get('pig')) } catch {} save = { carrots: 50, own: {}, on: {}, ...save };
  const keep = () => { store.set('pig', JSON.stringify(save)); $('carrots').textContent = 'Carrots: ' + save.carrots; };
  const wheek = (d = 0) => { beep(650, 1500, 0.2, 'sine', 0.12, d); beep(800, 1900, 0.24, 'sine', 0.12, d + 0.22); };
  P.earn = n => { if (!P.owner) return; save.carrots = Math.min(9999, save.carrots + n); keep(); };

  // ---- the hall (walls face inward only, so the doorway view can look straight in)
  const W = HALL.half * 2, L = HALL.long, H = HALL.high, hall = new THREE.Group(); scene.add(hall);
  const wallTex = paint(256, 256, (g, w, h) => { g.fillStyle = '#ffe3c4'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd3a6'; for (let i = 0; i < 4; i++) g.fillRect(i * 64, 0, 32, h); g.fillStyle = '#d98f63'; for (const [x, y] of [[48, 60], [176, 60], [112, 180], [240, 180]]) { g.beginPath(); g.ellipse(x, y, 11, 9, 0, 0, 7); g.fill(); for (let k = -1; k < 2; k++) { g.beginPath(); g.ellipse(x + k * 9, y - 14 + Math.abs(k) * 3, 4, 5, 0, 0, 7); g.fill(); } } }, 5, 2);
  const floorTex = paint(256, 256, (g, w, h) => { g.fillStyle = '#f0cf9c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = ['#e2b878', '#fbe4bb', '#d8a865', '#f7d9a4'][i % 4]; g.save(); g.translate(R() * w, R() * h); g.rotate(R() * 6); g.fillRect(-6, -2, 12, 4); g.restore(); } }, 5, 6);
  const wall = lam('#fff', { map: wallTex, emissive: '#3a2210' }), plane = (w, h, mat, p, r) => put(hall, new THREE.PlaneGeometry(w, h), mat, p, [1, 1, 1], r);
  plane(W, L, lam('#fff', { map: floorTex, emissive: '#2a1a08' }), [cx, 0, -L / 2], [-Math.PI / 2, 0, 0]); plane(W, L, lam('#8a4f35', { emissive: '#3a1d10' }), [cx, H, -L / 2], [Math.PI / 2, 0, 0]);
  plane(L, H, wall, [cx - W / 2, H / 2, -L / 2], [0, Math.PI / 2, 0]); plane(L, H, wall, [cx + W / 2, H / 2, -L / 2], [0, -Math.PI / 2, 0]); plane(W, H, wall, [cx, H / 2, -L], [0, 0, 0]);
  const side = W / 2 - DOOR.half; for (const s of [-1, 1]) plane(side, H, wall, [cx + s * (DOOR.half + side / 2), H / 2, 0], [0, Math.PI, 0]); plane(DOOR.half * 2, H - DOOR.high, wall, [cx, (H + DOOR.high) / 2, 0], [0, Math.PI, 0]);
  for (const b of roomBoxes) put(hall, box(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0), b.kind === 'hay' ? M.hay : b.kind === 'shop' ? M.plank : M.metal, [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2]);
  for (let i = 0; i < 5; i++) { put(hall, box(W, 0.35, 0.35), M.wood, [cx, H - 0.2, -3 - i * 5]); put(hall, ball(0.35), M.gold, [cx + (i % 2 ? 4 : -4), H - 1.3, -3 - i * 5]); }
  // shop stall, giant water bottle, screen
  const sz = HALL.shop[1]; for (let i = 0; i < 9; i++) put(hall, box(0.9, 0.08, 1.8), i % 2 ? M.white : M.carrot, [cx - 3.6 + i * 0.9, 4.1, sz + 0.2], [1, 1, 1], [0.35, 0, 0]);
  for (const s of [-1, 1]) put(hall, tube(0.09, 0.09, 4), M.wood, [cx + s * 4, 2, sz + 0.6]);
  const keeper = makePig(1); keeper.scale.setScalar(2); keeper.position.set(cx, 0.75, sz - 1.1); hall.add(keeper); put(keeper, tube(0.2, 0.22, 0.22), M.dark, [0, 0.9, 0.35]); put(keeper, tube(0.32, 0.32, 0.03), M.dark, [0, 0.8, 0.35]); put(keeper, tube(0.225, 0.225, 0.05), M.carrot, [0, 0.84, 0.35]);
  const glass = new THREE.MeshLambertMaterial({ color: '#8fd6ff', transparent: true, opacity: 0.55 }); put(hall, tube(1, 1, 3.6, 20), glass, [cx + W / 2 - 1.1, 5, -9]); put(hall, tube(0.4, 1, 0.8, 20), M.mint, [cx + W / 2 - 1.1, 2.8, -9]); put(hall, tube(0.12, 0.12, 1.4), M.metal, [cx + W / 2 - 1.3, 1.9, -9], [1, 1, 1], [0, 0, 0.2]);
  const words = (text, w, h, bg, fg) => new THREE.MeshBasicMaterial({ fog: false, map: paint(512, 512 * h / w | 0, (g, a, b) => { g.fillStyle = bg; g.fillRect(0, 0, a, b); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 90; do g.font = `700 ${s -= 4}px "Trebuchet MS",sans-serif`; while (g.measureText(text).width > a * 0.9 || s > b * 0.7); g.fillText(text, a / 2, b / 2); }) });
  put(hall, new THREE.PlaneGeometry(6, 1.1), words('PIGGY SHOP', 6, 1.1, '#5a2f1c', '#ffd15c'), [cx, 5.3, sz + 0.9]);
  const [tx, tz] = HALL.computer; put(hall, new THREE.PlaneGeometry(1.7, 1), words('PIGGY MENU', 1.7, 1, '#10362b', '#7cf2c4'), [tx + 0.62, 1.95, tz], [1, 1, 1], [0, Math.PI / 2, 0]); put(hall, box(0.15, 1.25, 1.95), M.dark, [tx + 0.53, 1.95, tz]);
  for (let i = 0; i < 8; i++) { const c = carrot(); c.position.set(cx + 5 + (i % 4) * 1.3, 0.3, -17 - (i >> 2) * 1.6); hall.add(c); carrots.push({ c, back: 0 }); }
  put(hall, box(5.8, 0.12, 3.6), lam('#6b4128'), [cx + 6.95, 0.03, -17.8]);
  for (let i = 0; i < 6; i++) { const g = makePig(i % 4); g.position.set(cx - 5 + R() * 10, 0, -5 - R() * 14); hall.add(g); pigs.push({ g, x: g.position.x, z: g.position.z, t: R() * 3, pet: 0, hop: 0 }); }

  // ---- the arch in the garden, its door, and the eye
  const arch = new THREE.Group(); arch.position.set(DOOR.x, 0, DOOR.z); scene.add(arch);
  for (const s of [-1, 1]) put(arch, box(0.35, DOOR.high + 0.3, 0.5), M.wood, [s * (DOOR.half + 0.175), (DOOR.high + 0.3) / 2, -0.1]); put(arch, box(DOOR.half * 2 + 0.9, 0.35, 0.6), M.wood, [0, DOOR.high + 0.32, -0.1]);
  put(arch, box(DOOR.half * 2, DOOR.high, 0.12), M.plank, [0, DOOR.high / 2, -0.28]); for (const s of [-1, 1]) put(arch, ball(0.3), M.wood, [s * 1.05, DOOR.high + 0.62, -0.1], [1, 0.85, 0.4]);
  const leafDoor = new THREE.Group(); arch.add(leafDoor); leafDoor.position.set(-DOOR.half, 0, 0.03); put(leafDoor, box(DOOR.half * 2, DOOR.high, 0.07), M.plank, [DOOR.half, DOOR.high / 2, 0]); for (const y of [0.6, 2.2]) put(leafDoor, box(DOOR.half * 2, 0.2, 0.1), M.wood, [DOOR.half, y, 0.01]); put(leafDoor, ball(0.1), M.gold, [DOOR.half * 1.75, 1.4, 0.1]);
  const eye = new THREE.Group(); eye.position.set(DOOR.half + 0.75, 1.5, 0.15); arch.add(eye); put(arch, tube(0.09, 0.14, 1.3), M.metal, [DOOR.half + 0.75, 0.6, 0.05]); put(eye, ball(0.32), M.white); put(eye, new THREE.TorusGeometry(0.33, 0.06, 8, 24), M.metal);
  const iris = lam('#7cf2c4', { emissive: '#2aa87b' }); put(eye, ball(0.17), iris, [0, 0, 0.22], [1, 1, 0.5]); put(eye, ball(0.08), M.dark, [0, 0, 0.3], [0.6, 1.2, 0.5]);
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0, 0.5), new THREE.MeshBasicMaterial({ color: '#ff4a5a', transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })); beam.geometry.dispose(); beam.geometry = new THREE.PlaneGeometry(1, 1).rotateX(Math.PI / 2).translate(0, 0, 0.5); beam.visible = false; scene.add(beam);

  // ---- impossible doorway: draw the far side to a picture, then show it exactly where the opening is
  const pic = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }), res = new THREE.Vector2(), cam2 = new THREE.PerspectiveCamera(); cam2.matrixAutoUpdate = false;
  const glassMat = new THREE.ShaderMaterial({ uniforms: { pic: { value: pic.texture }, res: { value: res } }, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D pic;uniform vec2 res;void main(){gl_FragColor=vec4(texture2D(pic,gl_FragCoord.xy/res).rgb,1.);\n#include <colorspace_fragment>\n}' });
  const hole = new THREE.PlaneGeometry(DOOR.half * 2, DOOR.high), holeOut = put(scene, hole, glassMat, [DOOR.x, DOOR.high / 2, DOOR.z]), holeIn = put(scene, hole, glassMat, [cx, DOOR.high / 2, 0], [1, 1, 1], [0, Math.PI, 0]);
  holeOut.visible = holeIn.visible = false; const inv = new THREE.Matrix4(), cut = new THREE.Plane(), c4 = new THREE.Vector4(), q4 = new THREE.Vector4();
  P.render = () => {
    const camIn = inHall(camera.position), pIn = inHall(me.body), plane = camIn ? 0 : DOOR.z, ahead = camIn ? -camera.position.z : camera.position.z - DOOR.z;
    const show = P.open && ahead > 0 && ahead < 45 && Math.abs(camera.position.x - (camIn ? cx : DOOR.x)) < 40, c = me.critter, b = me.body;
    const atDoor = show && Math.abs(b.z - (pIn ? 0 : DOOR.z)) < 1.7 && Math.abs(b.x - (pIn ? cx : DOOR.x)) < 2;
    // Your gecko can be half through the door, so each side draws its own half
    const place = side => { const k = side === pIn ? 0 : side ? 1 : -1; c.root.position.x += SHIFT.x * k; c.root.position.z += SHIFT.z * k; c.blob.position.x += SHIFT.x * k; c.blob.position.z += SHIFT.z * k; return () => { c.root.position.x -= SHIFT.x * k; c.root.position.z -= SHIFT.z * k; c.blob.position.x -= SHIFT.x * k; c.blob.position.z -= SHIFT.z * k; }; };
    holeOut.visible = holeIn.visible = false;
    if (show) {
      renderer.getDrawingBufferSize(res); if (pic.width !== res.x || pic.height !== res.y) pic.setSize(res.x, res.y);
      const k = camIn ? -1 : 1; cam2.projectionMatrix.copy(camera.projectionMatrix); cam2.far = camera.far; cam2.near = camera.near; camera.updateMatrixWorld(); cam2.matrix.copy(camera.matrixWorld); cam2.matrix.elements[12] += SHIFT.x * k; cam2.matrix.elements[14] += SHIFT.z * k; cam2.matrixWorldNeedsUpdate = true; cam2.updateMatrixWorld(true);
      if (ahead > 0.2) {                                // cut away anything on the near side of the far doorway
        const z = camIn ? DOOR.z : 0; cut.normal.set(0, 0, camIn ? 1 : -1); cut.constant = camIn ? -z : z; cut.applyMatrix4(inv.copy(cam2.matrixWorld).invert());
        const e = cam2.projectionMatrix.elements; c4.set(cut.normal.x, cut.normal.y, cut.normal.z, cut.constant); q4.set((Math.sign(c4.x) + e[8]) / e[0], (Math.sign(c4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c4.multiplyScalar(2 / c4.dot(q4)); e[2] = c4.x; e[6] = c4.y; e[10] = c4.z + 1; e[14] = c4.w;
      }
      const back = place(atDoor ? !camIn : pIn); renderer.setRenderTarget(pic); renderer.render(scene, cam2); renderer.setRenderTarget(null); back(); (camIn ? holeIn : holeOut).visible = true;
    }
    const back = place(atDoor ? camIn : pIn); renderer.render(scene, camera); back();
  };

  // ---- panels
  function close() { panel?.remove(); panel = null; }
  const btn = (text, fn) => Object.assign(document.createElement('button'), { type: 'button', textContent: text, onclick: fn });
  function show(title, fill) { close(); document.exitPointerLock?.(); panel = document.createElement('section'); panel.className = 'pigpanel'; const h = document.createElement('header'), t = document.createElement('b'); t.textContent = title; h.append(t, btn('Close', close)); panel.append(h); fill(panel); document.body.append(panel); }
  const gear = () => (save.on.armor ? 1 : 0) | (save.on.buddy ? 2 : 0);
  const wearIt = () => { send({ t: 'gear', g: gear() }); sand.special(P.owner && !!save.own.blaster); };
  function shop() {
    show('Piggy shop', p => {
      const m = document.createElement('p'); m.textContent = `You have ${save.carrots} carrots. Pick them in the patch, pet guinea pigs, or tag players for more.`; p.append(m);
      for (const it of ITEMS) {
        const d = document.createElement('div'), n = document.createElement('b'), s = document.createElement('span'); d.className = 'item'; n.textContent = it.name; s.textContent = it.text; const own = save.own[it.id];
        const b = btn(it.id === 'snack' || !own ? `${it.price} carrots` : it.id === 'blaster' ? 'Owned' : save.on[it.id] ? 'Take off' : 'Put on', () => {
          if (own && it.id !== 'snack') { if (it.id === 'blaster') return; save.on[it.id] = !save.on[it.id]; }
          else { if (save.carrots < it.price) { m.textContent = `You need ${it.price - save.carrots} more carrots for that.`; return; } save.carrots -= it.price; if (it.id === 'snack') { me.zoom = performance.now() + 30000; feed('Zoomies!'); } else { save.own[it.id] = true; if (it.id !== 'blaster') save.on[it.id] = true; } wheek(); }
          keep(); wearIt(); shop();
        }); d.append(n, b, s); p.append(d);
      }
    });
  }
  function menu() {
    show('Piggy mod menu', p => { const g = document.createElement('div'); g.className = 'grid'; const act = d => () => send({ t: 'pig', do: d });
      g.append(btn('Guinea pig stampede', act('stampede')), btn('Carrot rain', act('rain')), btn('Everyone gets a buddy', act('buddies')), btn('Giant WHEEK', act('wheek')), btn('Piggy size me', act('tiny')), btn('Normal size me', act('normal')), btn('Zoomies', () => { me.zoom = performance.now() + 15000; wheek(); })); p.append(g); const bossB = btn('Spawn boss: Grumblewheek', () => { send({ t: 'boss' }); close(); }); bossB.className = 'bossbtn'; p.append(bossB);
      const h = document.createElement('b'), s = document.createElement('select'), r = document.createElement('div'); h.textContent = 'Piggy Police'; r.className = 'police'; s.setAttribute('aria-label', 'Player to arrest');
      for (const q of players()) s.append(Object.assign(document.createElement('option'), { value: q.id, textContent: q.name }));
      // The brother button: he asked for this one himself
      const bro = players().find(q => q.name === 'ColtieBoltie1');
      if (bro) { const b = btn('Arrest ColtieBoltie1!', () => { send({ t: 'pig', do: 'arrest', id: bro.id }); close(); }); b.className = 'bro'; r.append(b); }
      r.append(h, s, btn('Send the army', () => { send({ t: 'pig', do: 'arrest', id: +s.value }); close(); })); p.append(r); });
  }
  P.menu = () => { if (panel) close(); else if (P.owner) menu(); };
  P.act = () => { if (panel) return close(); if (near?.run) return near.run(); if (near?.shop) shop(); else if (near?.pig) { const q = near.pig; q.pet = performance.now() + 6000; q.hop = 1; wheek(); P.earn(2); feed('Wheek! +2 carrots'); } else if (P.open) menu(); };
  $('act').onclick = e => { e.currentTarget.blur(); P.act(); }; $('btnPig').onclick = e => { e.currentTarget.blur(); P.menu(); };

  P.join = owner => { P.owner = owner; P.open = false; me.body.door = false; scanT = 0; swing = 0; close(); $('btnPig').hidden = true; $('carrots').hidden = !owner; keep(); wearIt(); };
  P.leave = () => { P.join(false); $('act').hidden = true; };
  const running = [], rain = [], squads = new Map();
  P.message = (m, now) => {
    if (m.t === 'scan') { scanT = 0; waitScan = now + 4000; if (m.ok) { P.open = true; me.body.door = true; $('btnPig').hidden = false; iris.color.set('#7cf2c4'); big('ACCESS GRANTED', 'Walk through the door.', 2500); wheek(); } else { iris.color.set('#ff4a5a'); beep(300, 90, 0.5, 'sawtooth', 0.15); setTimeout(() => big('ACCESS DENIED', 'The eye does not know you.', 2200), 60); } }
    else if (m.t === 'say') feed(m.text);
    else if (m.t === 'arrest') {
      const c = who(m.id); if (!c) return; const t = c.root.position, pigs = [];
      for (let i = 0; i < 14; i++) { const g = officer(i), a = i / 14 * 6.28; g.position.set(t.x + Math.cos(a) * 15, 0, t.z + Math.sin(a) * 15); scene.add(g); pigs.push({ g, a }); }
      squads.set(m.id, { pigs, mode: 'chase', until: now + 16000 }); [0, 0.5, 1].forEach(wheek);
      if (m.id === me.id) big('PIGGY POLICE!', 'A guinea pig army is after you!', 2600); else feed(`The Piggy Police are after ${nameOf(m.id)}!`);
    } else if (m.t === 'jail') { const q = squads.get(m.id); if (q) q.mode = 'guard'; beep(180, 90, 0.2, 'square', 0.1); if (m.id === me.id) big('TIME OUT!', 'Tap jump fast to wiggle free.', 3500); else feed(`${nameOf(m.id)} is in the time-out chair`); }
    else if (m.t === 'free') { const q = squads.get(m.id); if (q) { q.mode = 'leave'; q.until = now + 2500; } if (m.id === me.id) big(m.early ? 'You wiggled free!' : 'You are free!', '', 1500); else feed(m.early ? `${nameOf(m.id)} wiggled free!` : `${nameOf(m.id)} is free`); beep(400, 900, 0.2, 'triangle', 0.14); }
    else if (m.t === 'blocked') { feed(m.me ? 'Your Hay Armor blocked a tag!' : 'Their Hay Armor blocked you!'); beep(500, 200, 0.2, 'square', 0.08); }
    else if (m.t === 'pigfx') {
      wheek(); if (m.do === 'wheek') [0.4, 0.8, 1.2].forEach(wheek); if (m.do === 'buddies') buddyUntil = now + 20000;
      if (m.do === 'stampede') for (let i = 0; i < 16; i++) { const g = makePig(i % 4); g.scale.setScalar(1 + R() * 0.8); g.position.set(-44 - R() * 14, 0, -14 + R() * 28); g.rotation.y = Math.PI / 2; scene.add(g); running.push({ g, v: 11 + R() * 5 }); }
      if (m.do === 'rain') for (let i = 0; i < 50; i++) { const g = carrot(); g.position.set(me.body.x + R() * 30 - 15, 12 + R() * 22, me.body.z + R() * 30 - 15); scene.add(g); rain.push({ g, v: 0, life: 7 }); }
    }
  };

  P.frame = (dt, now) => {
    const b = me.body, inside = inHall(b), dx = b.x - DOOR.x, dz = b.z - DOOR.z;
    // scanner
    const spot = !P.open && !inside && now > waitScan && Math.abs(dx) < 3 && dz > 0.2 && dz < 5.5 && b.y < 3;
    eye.lookAt(inside ? DOOR.x : b.x, inside ? 1.5 : b.y + 0.3, inside ? DOOR.z + 5 : b.z); beam.visible = false;
    if (spot) {
      if (!scanT) { iris.color.set('#ffd15c'); big('EYE SCAN', 'Hold still...', 1500); } const was = scanT; scanT += dt; if ((was * 6 | 0) !== (scanT * 6 | 0)) beep(900, 1100, 0.05, 'square', 0.04);
      eye.getWorldPosition(beam.position); beam.lookAt(b.x, b.y + 0.2 + Math.sin(scanT * 9) * 0.5, b.z); beam.scale.set(0.9, 1, Math.hypot(b.x - beam.position.x, b.y - beam.position.y, b.z - beam.position.z)); beam.visible = true;
      if (scanT > 1.5) { scanT = 0; waitScan = now + 3000; send({ t: 'scan' }); }
    } else scanT = 0;
    swing += ((P.open ? 1 : 0) - swing) * Math.min(1, dt * 4); leafDoor.rotation.y = -swing * 1.9;
    // things to do in the hall
    near = null;
    if (inside) {
      keeper.position.y = 0.75 + Math.abs(Math.sin(now / 500)) * 0.12; keeper.rotation.y = Math.max(-0.6, Math.min(0.6, Math.atan2(b.x - cx, b.z - keeper.position.z)));
      if (Math.abs(b.x - cx) < 4.5 && b.z < sz + 4.4) near = { shop: true, text: 'Open the shop' }; else if (Math.hypot(b.x - tx, b.z - tz) < 3) near = { text: 'Piggy mod menu' };
      for (const c of carrots) { const live = now > c.back; c.c.visible = live; if (live && Math.hypot(b.x - c.c.position.x, b.z - c.c.position.z) < 0.9 && b.y < 1.5) { c.back = now + 25000; P.earn(5); feed('+5 carrots'); beep(500, 900, 0.1, 'triangle', 0.12); } }
      for (const p of pigs) {
        const g = p.g; p.t -= dt; if (p.t < 0) { p.t = 2 + R() * 4; p.x = cx - 7 + R() * 11; p.z = -4 - R() * 14; if (R() < 0.15) wheek(); }
        const px = p.x - g.position.x, pz = p.z - g.position.z, l = Math.hypot(px, pz), d = Math.hypot(b.x - g.position.x, b.z - g.position.z); p.hop = Math.max(0, p.hop - dt);
        if (l > 0.3 && d > 1.1) { g.position.x += px / l * dt * 1.7; g.position.z += pz / l * dt * 1.7; g.rotation.y = Math.atan2(px, pz); } g.position.y = l > 0.3 ? Math.abs(Math.sin(now / 90)) * 0.07 : 0; if (p.hop) g.position.y = Math.abs(Math.sin(p.hop * 9)) * 0.5;
        if (!near && d < 1.7 && now > p.pet) near = { pig: p, text: 'Pet the guinea pig' };
      }
    }
    near ??= P.other?.() || null;
    $('act').hidden = !near || !!panel; if (near) $('act').textContent = near.text + ' (G)';
    for (let i = running.length - 1; i >= 0; i--) { const r = running[i]; r.g.position.x += r.v * dt; r.g.position.y = Math.abs(Math.sin(now / 80 + i)) * 0.3; if (r.g.position.x > 50) { scene.remove(r.g); running.splice(i, 1); } }
    for (let i = rain.length - 1; i >= 0; i--) { const r = rain[i]; r.life -= dt; r.v -= 12 * dt; r.g.position.y += r.v * dt; r.g.rotation.x += dt * 3; if (r.g.position.y < 0.2) { r.g.position.y = 0.2; r.v *= -0.35; } if (r.life < 0) { scene.remove(r.g); rain.splice(i, 1); } }
    for (const [id, q] of squads) {
      const c = who(id), t = c?.root.position;
      if (!c || now > q.until) { for (const p of q.pigs) scene.remove(p.g); squads.delete(id); continue; }
      q.pigs.forEach((p, i) => {
        const g = p.g; if (q.mode === 'guard') p.a += dt * 0.7; const r = q.mode === 'leave' ? 40 : q.mode === 'guard' ? 2 + (i % 2) * 0.7 : 1.3, ex = t.x + Math.cos(p.a) * r - g.position.x, ez = t.z + Math.sin(p.a) * r - g.position.z, l = Math.hypot(ex, ez) || 1, v = Math.min(l, dt * (q.mode === 'guard' ? 4 : 11));
        g.position.x += ex / l * v; g.position.z += ez / l * v; const ground = c.blob.position.y - 0.04; g.position.y = (l < 6 ? ground : 0) + Math.abs(Math.sin(now / 70 + i)) * 0.25; if (l > 0.1) g.rotation.y = Math.atan2(ex, ez);
      });
    }
    for (const [c, g] of critters()) dress(c, g | (now < buddyUntil ? 2 : 0));
  };
  return P;
}
