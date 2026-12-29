// GECKO: SPROINGO's original player character. Shapes and textures are all made here in code.
import * as THREE from 'three';

function canvasTex(w, h, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

// Textures are pale so the player's chosen color tints them
const skinTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) {       // little scales
    g.fillStyle = rnd() > 0.5 ? '#e6e6e6' : '#fdfdfd'; g.beginPath(); g.arc(x + (y / 16 % 2) * 8, y, 7, 0, 7); g.fill();
  }
  for (let i = 0; i < 34; i++) {                                           // ringed spots
    const x = rnd() * w, y = rnd() * h, r = 12 + rnd() * 18;
    for (const ox of [-w, 0, w]) {
      g.fillStyle = '#7d7d8c'; g.beginPath(); g.ellipse(x + ox, y, r, r * 0.8, 0, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x + ox, y, r * 0.55, r * 0.42, 0, 0, 7); g.fill();
    }
  }
});
const bandTex = canvasTex(256, 64, (g, w, h) => {
  g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, w, h); g.fillStyle = '#74748a';
  for (let x = 12; x < w; x += 42) { g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 9, h / 2, x, h); g.lineTo(x + 18, h); g.quadraticCurveTo(x + 27, h / 2, x + 18, 0); g.fill(); }
});
const eyeTex = canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = '#ffb52e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8801a'; g.lineWidth = 2;
  for (let i = 0; i < 40; i++) { g.beginPath(); g.moveTo(rnd() * w, rnd() * h); g.lineTo(rnd() * w, rnd() * h); g.stroke(); }
});

function taperTube(points, r0, r1, seg = 36, sides = 10) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), geo = new THREE.TubeGeometry(curve, seg, 1, sides), p = geo.attributes.position, c = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) { curve.getPointAt(i / seg, c); const r = r0 + (r1 - r0) * i / seg; for (let j = 0; j <= sides; j++) { const k = i * (sides + 1) + j; p.setXYZ(k, c.x + (p.getX(k) - c.x) * r, c.y + (p.getY(k) - c.y) * r, c.z + (p.getZ(k) - c.z) * r); } }
  return geo;
}
const ball = (r, a = 18, b = 14) => new THREE.SphereGeometry(r, a, b);
// The smile follows the curve of the head
function smileGeo() {
  const pts = [];
  for (let i = -6; i <= 6; i++) { const t = i / 6, a = t * 0.8, up = -0.32 + t * t * 0.3, c = Math.cos(up); pts.push([Math.sin(a) * c * 0.503, 0.36 + Math.sin(up) * 0.31, 0.14 + Math.cos(a) * c * 0.466]); }
  return taperTube(pts, 0.014, 0.014, 24, 6);
}
const GEO = {
  torso: ball(0.42), head: ball(0.46, 24, 16), belly: ball(0.36), eye: ball(0.15), pupil: ball(0.1, 10, 10), lid: new THREE.SphereGeometry(0.165, 16, 8, 0, 6.3, 0, 1.15),
  smile: smileGeo(), fin: new THREE.ConeGeometry(0.09, 0.24, 5), nostril: ball(0.018, 6, 6),
  tail: taperTube([[0, -0.32, -0.25], [0, -0.42, -0.62], [0, -0.2, -0.98], [0, 0.18, -1.02], [0, 0.32, -0.76], [0, 0.14, -0.6], [0, 0.04, -0.76]], 0.17, 0.05),
  leg: ball(0.15, 12, 10), palm: ball(0.13, 12, 8), toe: ball(0.075, 10, 8), tip: ball(0.09, 10, 8)
};
// Arm runs from z=0 to z=1 and is stretched to reach the hand
export const armGeo = side => taperTube([[0, 0, 0], [side * 0.1, 0.05, 0.35], [side * 0.1, 0.03, 0.7], [0, 0, 1]], 0.12, 0.08, 14, 9);
const ARM = { '-1': armGeo(-1), 1: armGeo(1) };
const lam = (color, o) => new THREE.MeshLambertMaterial({ color, ...o });
const SHARED = { cream: lam('#fff0cf'), eye: lam('#fff', { map: eyeTex }), dark: lam('#1c1230'), fin: lam('#ff6f91'), pad: lam('#ffb7a1') };

// Join parts that share a material, so phones have far less to draw. Shapes are only joined once.
const joined = new Map();
export function joinParts(group, key) {
  const parts = group.children.filter(m => m.isMesh), mats = [...new Set(parts.map(m => m.material))];
  mats.forEach((mat, i) => {
    const id = key + i;
    if (!joined.has(id)) {
      const data = { position: [], normal: [], uv: [] };
      for (const m of parts) if (m.material === mat) { m.updateMatrix(); const g = m.geometry.toNonIndexed().applyMatrix4(m.matrix); for (const k in data) for (const v of g.attributes[k].array) data[k].push(v); }
      const geo = new THREE.BufferGeometry(); for (const k in data) geo.setAttribute(k, new THREE.Float32BufferAttribute(data[k], k === 'uv' ? 2 : 3)); joined.set(id, geo);
    }
    group.add(new THREE.Mesh(joined.get(id), mat));
  });
  group.remove(...parts);
}

export function makeGecko(color, join = true) {
  const skin = lam(color, { map: skinTex }), band = lam(color, { map: bandTex }), tip = lam('#ffd15c');
  const root = new THREE.Group(), head = new THREE.Group(); root.name = 'Gecko'; head.name = 'Body'; root.add(head);
  const put = (parent, geo, mat, p, s = [1, 1, 1], r = [0, 0, 0], name = '') => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.scale.set(...s); m.rotation.set(...r); m.name = name; parent.add(m); return m; };
  put(head, GEO.torso, skin, [0, -0.12, 0], [0.88, 1.05, 0.85], [0, 0, 0], 'Torso');
  put(head, GEO.belly, SHARED.cream, [0, -0.14, 0.1], [0.82, 1, 0.82], [0, 0, 0], 'Belly');
  put(head, GEO.head, skin, [0, 0.36, 0.14], [1.08, 0.66, 1], [0, 0, 0], 'Head');
  put(head, GEO.smile, SHARED.dark, [0, 0, 0], undefined, undefined, 'Smile');
  for (const s of [-1, 1]) {
    put(head, GEO.eye, SHARED.eye, [s * 0.3, 0.6, 0.24], undefined, undefined, 'Eye');
    put(head, GEO.pupil, SHARED.dark, [s * 0.32, 0.61, 0.335], [0.35, 1, 0.65], [0, s * 0.25, 0], 'Pupil');
    put(head, GEO.lid, skin, [s * 0.3, 0.605, 0.235], undefined, [-0.45, 0, -s * 0.15], 'Eyelid');
    put(head, GEO.nostril, SHARED.dark, [s * 0.07, 0.43, 0.585], undefined, undefined, 'Nostril');
    put(head, GEO.leg, skin, [s * 0.27, -0.42, 0.02], [1, 1, 1.15], undefined, 'Leg');
    put(head, GEO.palm, skin, [s * 0.3, -0.54, 0.14], [1, 0.4, 1.2], undefined, 'Foot');
    for (const k of [-1, 0, 1]) put(head, GEO.toe, SHARED.pad, [s * 0.3 + k * 0.11, -0.55, 0.3 - Math.abs(k) * 0.05], [1, 0.6, 1], undefined, 'Toe');
  }
  [[0.68, -0.02, 0.9], [0.56, -0.25, 1], [0.27, -0.37, 1], [0.02, -0.39, 0.85]].forEach(([y, z, s], i) => put(head, GEO.fin, SHARED.fin, [0, y, z], [0.45 * s, s, s], [-0.4 - i * 0.38, 0, 0], 'Fin'));
  const tail = new THREE.Group(); tail.name = 'Tail'; head.add(tail);
  put(tail, GEO.tail, band, [0, 0, 0]); put(tail, GEO.tip, tip, [0, 0.04, -0.76], undefined, undefined, 'TailTip');
  const arms = [-1, 1].map(side => {
    const coil = put(root, ARM[side], band, [side * 0.34, 0, 0.05], undefined, undefined, side < 0 ? 'ArmA' : 'ArmB');
    const mitt = new THREE.Group(); mitt.name = side < 0 ? 'HandA' : 'HandB'; root.add(mitt);
    put(mitt, GEO.palm, skin, [0, 0, 0], [1, 0.75, 1]);
    for (const k of [-1.1, -0.37, 0.37, 1.1]) put(mitt, GEO.toe, SHARED.pad, [Math.sin(k) * 0.17, 0, Math.cos(k) * 0.17], [1, 0.7, 1]);
    return { side, coil, mitt, at: new THREE.Vector3(side * 0.8, -0.4, 0.2) };
  });
  if (join) { joinParts(head, 'body'); arms.forEach(a => joinParts(a.mitt, 'hand')); }
  return { root, head, tail, arms, skins: [skin, band], tip };
}
