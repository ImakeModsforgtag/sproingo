// Draws Grumblewheek, his food, and the fullness bar.
import * as THREE from 'three';
import { HALF, inHall } from './world.js';
import { makePig, carrot } from './pigroom.js';
import { joinParts } from './gecko.js';

const $ = id => document.getElementById(id), lam = (c, o) => new THREE.MeshLambertMaterial({ color: c, ...o });
const add = (g, geo, mat, p, s = [1, 1, 1], r = [0, 0, 0]) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.scale.set(...s); m.rotation.set(...r); g.add(m); return m; };
const SIZE = 4.2, RANGE = 11; let mats;
function hay() { const g = new THREE.Group(); add(g, new THREE.BoxGeometry(0.85, 0.55, 0.6), mats.hay, [0, 0, 0]); for (const x of [-0.22, 0.22]) add(g, new THREE.BoxGeometry(0.06, 0.58, 0.63), mats.string, [x, 0, 0]); for (let i = 0; i < 9; i++) add(g, new THREE.BoxGeometry(0.03, 0.3, 0.03), mats.hay, [Math.sin(i * 2.4) * 0.36, 0.25, Math.cos(i * 2.4) * 0.24], undefined, [i, 0, i * 1.7]); joinParts(g, 'haybit'); return g; }
function makeBoss() {
  const root = new THREE.Group(), pig = makePig(4); root.add(pig); const extra = new THREE.Group(); pig.add(extra);
  // shaggy mane, stormy brows, a dinner napkin and an empty bowl for a hat
  for (let i = 0; i < 34; i++) { const a = i * 2.4, z = 0.22 - (i % 7) * 0.13; add(extra, new THREE.ConeGeometry(0.07, 0.34, 5), i % 3 ? mats.mane : mats.streak, [Math.sin(a) * 0.36, 0.62 + Math.cos(a) * 0.2, z], undefined, [-0.9, 0, -Math.sin(a) * 0.9]); }
  for (const s of [-1, 1]) add(extra, new THREE.BoxGeometry(0.2, 0.05, 0.06), mats.dark, [s * 0.18, 0.7, 0.66], undefined, [0, 0, s * 0.5]);
  add(extra, new THREE.ConeGeometry(0.24, 0.34, 4), mats.napkin, [0, 0.2, 0.62], [1, 1, 0.25], [Math.PI, 0, 0]); for (let i = 0; i < 4; i++) add(extra, new THREE.SphereGeometry(0.025, 6, 6), mats.dot, [(i % 2 ? 0.07 : -0.07) * (i > 1 ? 0.5 : 1), 0.29 - (i >> 1) * 0.1, 0.685]);
  add(extra, new THREE.CylinderGeometry(0.14, 0.2, 0.13, 18), mats.bowl, [0, 0.86, 0.34], undefined, [0.15, 0, 0.12]); joinParts(extra, 'bossbits');
  root.scale.setScalar(SIZE); return { root, pig };
}

export function createBossView({ scene, me, send, feed, big, beep, who, nameOf, earn }) {
  const B = { on: false }; let boss = null, from = { x: 0, z: 0, r: 0 }, to = from, at = 0, state = null, carry = [], hop = 0, squash = 0, sleeping = 0, away = 0, rings = [];
  const food = new Map(), flying = [];
  const ready = () => { mats ??= { hay: lam('#efcb62'), string: lam('#a0522d'), mane: lam('#51406b'), streak: lam('#d9c7f0'), dark: lam('#1c1230'), napkin: lam('#ff5f6d'), dot: lam('#fff'), bowl: lam('#5fc9e8'), beam: new THREE.MeshBasicMaterial({ color: '#fff2b0', transparent: true, opacity: 0.22, depthWrite: false }), ring: new THREE.MeshBasicMaterial({ color: '#ffd15c', transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }) }; };
  const drop = () => { if (boss) scene.remove(boss.root); boss = null; };
  function text() {
    $('boss').hidden = !B.on; if (!B.on || !state) return;
    $('bossFill').style.width = state.full / state.goal * 100 + '%'; $('bossName').textContent = `Grumblewheek  ${state.full} of ${state.goal} full  ${Math.floor(state.left / 60)}:${String(state.left % 60).padStart(2, '0')}`;
    const c = carry.filter(k => !k).length, h = carry.length - c; $('bossCarry').textContent = carry.length ? `Holding ${[c && `${c} carrot${c > 1 ? 's' : ''}`, h && `${h} hay`].filter(Boolean).join(' and ')}. Get close and feed him!` : 'Find carrots and hay. Hay fills him twice as much.';
  }
  B.reset = () => { drop(); for (const f of food.values()) scene.remove(f); food.clear(); for (const f of flying) scene.remove(f.g); flying.length = 0; B.on = false; carry = []; state = null; sleeping = away = 0; text(); };
  // What the yellow button does near the boss
  B.near = () => B.on && carry.length && !inHall(me.body) && boss && Math.hypot(boss.root.position.x - me.body.x, me.body.y - 1.5, boss.root.position.z - me.body.z) < RANGE ? { text: 'Feed Grumblewheek', run: () => send({ t: 'feed' }) } : null;

  B.message = (m, now) => {
    ready();
    if (m.t === 'bossin') { B.reset(); B.on = true; big('GRUMBLEWHEEK IS HANGRY!', 'Feed him carrots and hay before time runs out.', 4000); beep(120, 50, 0.9, 'sawtooth', 0.16); beep(500, 1500, 0.5, 'sine', 0.12, 0.7); }
    else if (m.t === 'boss') {
      if (sleeping || away) return; B.on = true; state = m; if (!boss) { boss = makeBoss(); boss.root.position.set(m.x, 14, m.z); boss.fall = 14; scene.add(boss.root); from = to = m; }
      from = { x: boss.root.position.x, z: boss.root.position.z }; to = m; at = now; text();
    } else if (m.t === 'food') {
      const seen = new Set(m.f.map(f => f[0])); for (const [id, g] of food) if (!seen.has(id)) { scene.remove(g); food.delete(id); }
      for (const [id, k, x, y, z] of m.f) if (!food.has(id)) { const g = new THREE.Group(), it = k ? hay() : carrot(); it.scale.setScalar(k ? 1 : 1.5); g.add(it); add(g, new THREE.CylinderGeometry(0.28, 0.45, 6, 12, 1, true), mats.beam, [0, 3, 0]); g.position.set(x, y, z); scene.add(g); food.set(id, g); }
    } else if (m.t === 'carry') { if (m.c.length > carry.length) beep(500, 900, 0.1, 'triangle', 0.13); carry = m.c; text(); }
    else if (m.t === 'fed') { const c = who(m.id); if (!c || !boss) return; const g = m.k ? hay() : carrot(); g.position.copy(c.root.position); g.position.y += 0.5; scene.add(g); flying.push({ g, s: g.position.clone(), t: 0 }); }
    else if (m.t === 'windup') { hop = 0.8; beep(90, 200, 0.6, 'sawtooth', 0.1); }
    else if (m.t === 'stomp' && boss) { squash = 1; const r = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40), mats.ring); r.rotation.x = -Math.PI / 2; r.position.set(boss.root.position.x, 0.15, boss.root.position.z); scene.add(r); rings.push({ r, t: 0 }); beep(100, 30, 0.4, 'sine', 0.3); }
    else if (m.t === 'bossout') {
      B.on = false; carry = []; text();
      if (m.won) { sleeping = now + 7000; big('GRUMBLEWHEEK IS FULL!', m.top ? `${m.top === me.id ? 'You' : nameOf(m.top)} fed him the most. He needs a nap now.` : 'He needs a nap now.', 5000); [523, 659, 784, 1046].forEach((f, i) => beep(f, f, 0.22, 'triangle', 0.15, i * 0.14)); beep(110, 60, 0.5, 'sawtooth', 0.12, 0.8); if (m.helped.includes(me.id)) { feed('+15 points for helping'); earn(50); } }
      else { away = now + 3500; big('He stomped off hungry!', 'Try again with more snacks.', 3500); }
    }
  };

  B.frame = (dt, now) => {
    for (const g of food.values()) { g.children[0].rotation.y += dt * 1.6; g.children[0].position.y = 0.15 + Math.sin(now / 350 + g.position.x) * 0.14; }
    for (let i = rings.length - 1; i >= 0; i--) { const q = rings[i]; q.t += dt * 1.8; q.r.scale.setScalar(1 + q.t * 9); if (q.t > 1) { scene.remove(q.r); q.r.geometry.dispose(); rings.splice(i, 1); } }
    if (!boss) return; const r = boss.root, p = boss.pig, k = Math.min(1, (now - at) / 110), fat = state ? state.full / state.goal : 0; hop = Math.max(0, hop - dt); squash = Math.max(0, squash - dt * 3);
    let y = 0; if (boss.fall > 0) { boss.fall = Math.max(0, boss.fall - dt * 16); y = boss.fall; if (!boss.fall) squash = 1; }
    if (sleeping) { p.rotation.z += (1.35 - p.rotation.z) * Math.min(1, dt * 3); p.position.y = 0.32 * Math.sin(p.rotation.z); squash = (Math.sin(now / 450) + 1) * 0.15; if (now > sleeping) { sleeping = 0; drop(); return; } }
    else if (away) { r.position.x += Math.sin(r.rotation.y) * dt * 11; r.position.z += Math.cos(r.rotation.y) * dt * 11; if (now > away) { away = 0; drop(); return; } }
    else { r.position.x = from.x + (to.x - from.x) * k; r.position.z = from.z + (to.z - from.z) * k; r.rotation.y += Math.atan2(Math.sin(to.r - r.rotation.y), Math.cos(to.r - r.rotation.y)) * Math.min(1, dt * 5); p.rotation.z = Math.sin(now / 160) * 0.05; y += Math.abs(Math.sin(now / 160)) * 0.18 + Math.sin(Math.min(1, hop / 0.8) * Math.PI) * 2.4; }
    r.position.y = y; p.scale.set((1 + fat * 0.28) * (1 + squash * 0.2), 1 - squash * 0.25, (1 + fat * 0.08) * (1 + squash * 0.1));
    for (let i = flying.length - 1; i >= 0; i--) { const f = flying[i]; f.t += dt * 2.2; const fx = r.position.x + Math.sin(r.rotation.y) * 3, fz = r.position.z + Math.cos(r.rotation.y) * 3; f.g.position.set(f.s.x + (fx - f.s.x) * f.t, f.s.y + (1.7 - f.s.y) * f.t + Math.sin(Math.min(1, f.t) * Math.PI) * 2.5, f.s.z + (fz - f.s.z) * f.t); f.g.rotation.x += dt * 9; if (f.t >= 1) { scene.remove(f.g); flying.splice(i, 1); squash = 0.7; beep(300, 180, 0.08, 'square', 0.08); beep(260, 150, 0.08, 'square', 0.08, 0.12); } }
  };
  return B;
}
