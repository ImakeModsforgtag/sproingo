// A soft toy a gecko can carry
import * as THREE from 'three';
import { joinParts } from './gecko.js';

let mats;
function materials() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 2600; i++) { g.strokeStyle = Math.random() < 0.5 ? '#e9dfe6' : '#fff'; const x = Math.random() * 128, y = Math.random() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.random() * 5 - 2.5, y + 3); g.stroke(); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(2, 2);
  const m = (color, o) => new THREE.MeshLambertMaterial({ color, ...o });
  return { cloth: m('#ffc2d6', { map }), frill: m('#e8508c', { map }), tummy: m('#fff0e4', { map }), thread: m('#5a2546'), patch: m('#8fd9d2', { map }) };
}
export function makePlush() {
  mats ??= materials(); const { cloth, frill, tummy, thread, patch } = mats, g = new THREE.Group();
  const ball = (mat, p, s, r = [0, 0, 0]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), mat); m.position.set(...p); m.scale.set(...s); m.rotation.set(...r); g.add(m); };
  const line = (pts, r = 0.008) => g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 12, r, 5), thread));
  ball(cloth, [0, 0.36, 0.02], [0.27, 0.19, 0.2]);                       // head
  ball(cloth, [0, 0.12, 0], [0.16, 0.18, 0.14]); ball(tummy, [0, 0.11, 0.045], [0.115, 0.135, 0.11]);
  ball(cloth, [0, 0.04, -0.2], [0.055, 0.1, 0.2], [0.35, 0, 0]); ball(frill, [0, 0.1, -0.22], [0.018, 0.12, 0.19], [0.35, 0, 0]);
  for (const s of [-1, 1]) {
    [[0.52, 0.75], [0.4, 0.2], [0.28, -0.35]].forEach(([y, tilt], i) => {   // feathery gills
      const len = 0.15 - i * 0.015, x = s * (0.25 + len * 0.6 * Math.cos(tilt)), yy = y + len * 0.5 * Math.sin(tilt);
      ball(cloth, [x, yy, -0.02], [len, 0.028, 0.028], [0, 0, s * tilt]);
      for (let k = 0; k < 4; k++) { const t = (k - 1) * 0.055; ball(frill, [x + s * Math.cos(tilt) * t, yy + Math.sin(tilt) * t, -0.045], [0.02, 0.055, 0.02], [0.3, 0, s * (tilt - 0.5)]); }
    });
    ball(thread, [s * 0.135, 0.38, 0.19], [0.032, 0.036, 0.022]); ball(tummy, [s * 0.127, 0.394, 0.21], [0.009, 0.009, 0.006]);
    ball(frill, [s * 0.185, 0.32, 0.165], [0.035, 0.022, 0.015], [0, s * 0.6, 0]);
    ball(cloth, [s * 0.16, 0.16, 0.06], [0.05, 0.05, 0.1], [0.3, s * 0.6, 0]); ball(cloth, [s * 0.1, -0.02, 0.1], [0.06, 0.05, 0.1]);
  }
  line([[-0.07, 0.325, 0.213], [-0.035, 0.305, 0.22], [0, 0.318, 0.222], [0.035, 0.305, 0.22], [0.07, 0.325, 0.213]]);
  ball(patch, [0.1, 0.48, 0.1], [0.06, 0.05, 0.05], [0.5, 0, -0.4]);        // sewn-on patch
  for (let i = 0; i < 4; i++) line([[-0.02, 0.04 + i * 0.045, 0.155 - Math.abs(i - 1.5) * 0.008], [0.02, 0.05 + i * 0.045, 0.155 - Math.abs(i - 1.5) * 0.008]], 0.006);
  joinParts(g, 'plush'); return g;
}
