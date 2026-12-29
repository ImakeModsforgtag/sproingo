// SANDBOX, browser side: draws NPCs, blasters, shots and explosions, and handles aiming.
import * as THREE from 'three';
import { solidAt, HALF } from './world.js';
import { WEAPONS, KINDS, BERRY } from './arsenal.js';
import { model } from './models.js';

const $ = id => document.getElementById(id);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const ball = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
const part = (g, geo, mat, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.scale.set(...s); m.rotation.set(...r); g.add(m); return m; };

const M = { bubble: new THREE.MeshBasicMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.3, depthWrite: false }) };

function makeEnt(kind) {
  const root = new THREE.Group(), body = new THREE.Group(), feet = []; root.add(body); body.add(model('ent' + kind));
  if (kind !== BERRY) for (const s of [-1, 1]) { const f = model('foot'); f.position.set(s * 0.2, -0.52, 0); root.add(f); feet.push(f); }
  const bub = part(root, ball(0.95), M.bubble); bub.visible = false; root.scale.setScalar(KINDS[kind].size);
  return { root, body, feet, bub, kind, snaps: [], hp: 1, punch: 0, phase: Math.random() * 6 };
}
const makeGun = w => model('gun' + w), SHOTS = ['seed', 'berry', '', '', 'hayball'];

export function createSandbox({ scene, camera, me, send, feed, big, beep, noise }) {
  const S = { on: false, weapon: 0, hold: false, ents: new Map(), shake: 0 };
  const shots = [], flashes = []; let wait = 0, muzzle = V();
  const N = 260, bits = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.13, 0), new THREE.MeshLambertMaterial(), N), dust = Array.from({ length: N }, () => ({ life: 0, p: V(), v: V(), s: 1 })), O = new THREE.Object3D(); let nextBit = 0;
  bits.frustumCulled = false; bits.visible = false; scene.add(bits); for (let i = 0; i < N; i++) bits.setColorAt(i, new THREE.Color('#fff'));
  const col = new THREE.Color();
  function burst(p, n, colors, speed, size = 1) { for (let i = 0; i < n; i++) { const k = nextBit++ % N, d = dust[k]; d.life = 0.5 + Math.random() * 0.7; d.p.copy(p); d.v.set(Math.random() - .5, Math.random() * 0.8, Math.random() - .5).normalize().multiplyScalar(speed * (0.4 + Math.random())); d.s = size * (0.6 + Math.random()); bits.setColorAt(k, col.set(colors[i % colors.length])); } bits.instanceColor.needsUpdate = true; }
  const flashGeo = ball(1, 20, 14);
  function flash(p, r, color, t = 0.35) { const m = new THREE.Mesh(flashGeo, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false })); m.position.copy(p); m.scale.setScalar(0.1); scene.add(m); flashes.push({ m, r, t, life: t }); }
  const drop = e => scene.remove(e.root);

  S.enter = on => {
    S.on = on; S.hold = false; bits.visible = on; for (const e of S.ents.values()) drop(e); S.ents.clear(); for (const s of shots) scene.remove(s.m); shots.length = 0;
    document.body.classList.toggle('box', on); $('bar').hidden = !on; $('tFire').hidden = !on; $('spawner').hidden = true; if (on) S.pick(S.weapon);
  };
  // The fifth blaster only shows for its owner
  let extra = false; S.special = on => { extra = on; $('guns').lastChild.hidden = !on; if (!on && WEAPONS[S.weapon].special) S.weapon = 0; };
  S.pick = w => { const n = WEAPONS.length - (extra ? 0 : 1); S.weapon = (w + n) % n; [...$('guns').children].forEach((b, i) => b.setAttribute('aria-pressed', i === S.weapon)); $('gunName').textContent = WEAPONS[S.weapon].name; send({ t: 'w', w: S.weapon }); };
  // Give a gecko the right blaster in its right hand
  S.arm = (critter, w) => { if (critter.gunId === w) return; if (critter.gun) critter.arms[0].mitt.remove(critter.gun); critter.gunId = w; critter.gun = w >= 0 ? makeGun(w) : null; if (critter.gun) critter.arms[0].mitt.add(critter.gun); };

  function aim(assist) {
    const dir = camera.getWorldDirection(V()), from = camera.position.clone(), b = me.body, start = Math.max(0.5, from.distanceTo(V(b.x, b.y, b.z)));
    if (assist) { let best = 0.985; const base = dir.clone(); for (const e of S.ents.values()) { const t = e.root.position.clone().sub(from), d = t.length(); if (d > 45 || d < start) continue; t.normalize(); const c = t.dot(base); if (c > best) { best = c; dir.copy(t); } } }
    const p = V(); for (let d = start; d < 60; d += 0.25) { p.copy(from).addScaledVector(dir, d); if (solidAt(p.x, p.y, p.z)) break; let hit = false; for (const e of S.ents.values()) if (e.root.position.distanceTo(p) < 0.7 * KINDS[e.kind].size) { hit = true; break; } if (hit) break; }
    return p;
  }
  function draw(w, p, d) {
    const W = WEAPONS[w];
    if (W.cone) { for (let i = 1; i < 4; i++) flash(p.clone().addScaledVector(d, i * 2), 0.5 + i * 0.5, '#e6f7ff', 0.2 + i * 0.07); burst(p.clone().addScaledVector(d, 1.5), 10, ['#fff', '#d5f1ff'], 9, 0.7); beep(160, 60, 0.25, 'triangle', 0.2); return; }
    const m = w === 3 ? new THREE.Mesh(ball(0.3), M.bubble) : model(SHOTS[w]); m.lookAt(d); m.position.copy(p).addScaledVector(d, 0.6); scene.add(m); shots.push({ m, v: d.clone().multiplyScalar(W.speed), drop: W.drop, life: 2.5, w });
    if (w === 0) beep(700, 300, 0.06, 'square', 0.04); if (w === 1) beep(220, 90, 0.18, 'triangle', 0.18); if (w === 3) beep(500, 1000, 0.12, 'sine', 0.1); if (w === 4) beep(700, 1700, 0.2, 'sine', 0.1);
  }
  S.spawn = (k, n = 1, mix = false) => { const p = aim(false), b = me.body, d = Math.hypot(p.x - b.x, p.z - b.z); if (d > 25) { p.x = b.x + (p.x - b.x) / d * 14; p.z = b.z + (p.z - b.z) / d * 14; p.y = 1; } send({ t: 'spawn', k, n, mix, p: [p.x, Math.max(0.6, p.y), p.z] }); beep(300, 600, 0.12, 'sine', 0.1); };

  S.message = (m, now) => {
    if (m.t === 'ents') {
      const seen = new Set();
      for (const [id, kind, x, y, z, r, hp, bub] of m.e) { seen.add(id); let e = S.ents.get(id); if (!e) { e = makeEnt(kind); e.root.position.set(x, y, z); S.ents.set(id, e); scene.add(e.root); burst(V(x, y, z), 5, ['#fff'], 3, 0.6); } if (hp < e.hp) e.punch = 1; e.hp = hp; e.bub.visible = !!bub; e.snaps.push({ at: now, x, y, z, r }); if (e.snaps.length > 8) e.snaps.shift(); }
      for (const [id, e] of S.ents) if (!seen.has(id)) { drop(e); S.ents.delete(id); }
    } else if (m.t === 'shot') draw(m.w, V(...m.p), V(...m.d));
    else if (m.t === 'boom') {
      const p = V(...m.p), d = p.distanceTo(camera.position); flash(p, m.r, '#ff8a3c', 0.45); flash(p, m.r * 0.7, '#fff1a8', 0.28); flash(p, m.r * 1.25, '#ff5f7a', 0.55); burst(p, 34, ['#ffd15c', '#ff6b57', '#fff1d0', '#ff5f7a'], 13, 1.4); S.shake = Math.min(1, S.shake + Math.max(0, 1 - d / 28)); noise(Math.max(0.03, 0.4 * (1 - d / 60)));
    } else if (m.t === 'pop') { const c = [['#c95aa8', '#fff3e0'], ['#d9622f', '#8a2d22'], ['#ffe25a', '#f29a2e'], ['#8d2560', '#c2427f']][m.k]; burst(V(...m.p), m.k === 3 ? 60 : 18, [...c, '#5fbf5a'], 7, m.k === 3 ? 2 : 1); beep(300, 900, 0.1, 'triangle', 0.12); }
    else if (m.t === 'push') { const b = me.body; b.vx += m.v[0]; b.vy = Math.min(26, Math.max(0, b.vy) + m.v[1]); b.vz += m.v[2]; b.ground = false; b.cling = null; b.clingWait = 0.3; }
    else if (m.t === 'ko') { burst(V(...m.p), 24, ['#7cf2c4', '#fff', '#ffd15c'], 7); if (m.id === me.id) big('Bonked!', 'Back at full health.', 1500); }
    else if (m.t === 'full') feed('The sandbox is full. Pop some or press Clear.');
  };

  S.frame = (dt, now, touch) => {
    if (!S.on) return; wait -= dt;
    if (S.hold && wait <= 0 && !me.frozen && !me.jailed) {
      const W = WEAPONS[S.weapon], b = me.body, p = aim(touch); wait = W.wait; muzzle.set(b.x, b.y + 0.35, b.z);
      if (W.drop) { const t = p.distanceTo(muzzle) / W.speed; p.y += 0.5 * W.drop * t * t; }
      const d = p.sub(muzzle).normalize(); send({ t: 'fire', w: S.weapon, d: d.toArray().map(c => +c.toFixed(3)) }); draw(S.weapon, muzzle.clone(), d);
    }
    for (const e of S.ents.values()) {
      const s = e.snaps, at = now - 180; let i = s.length - 1; while (i > 0 && s[i].at > at) i--; const p = s[i], q = s[Math.min(i + 1, s.length - 1)], k = q.at > p.at ? Math.max(0, Math.min(1, (at - p.at) / (q.at - p.at))) : 0, r = e.root;
      const size = KINDS[e.kind].size, x = p.x + (q.x - p.x) * k, y = p.y + (q.y - p.y) * k + (size - 1) * HALF, z = p.z + (q.z - p.z) * k, sp = Math.min(8, Math.hypot(x - r.position.x, z - r.position.z) / dt);
      r.position.set(x, y, z); r.rotation.y += Math.atan2(Math.sin(q.r - r.rotation.y), Math.cos(q.r - r.rotation.y)) * Math.min(1, dt * 9); e.phase += dt * (2 + sp * 2.2); e.punch = Math.max(0, e.punch - dt * 6);
      if (e.kind === BERRY) { e.body.scale.setScalar(1 + Math.sin(now / 300 + e.phase) * 0.03); continue; }
      const run = Math.min(1, sp / 2), puff = e.kind === 2 ? 1 + Math.max(0, 1 - r.position.distanceTo(V(me.body.x, me.body.y, me.body.z)) / 7) * (0.18 + Math.sin(now / 60) * 0.12) : 1;
      e.body.position.y = Math.abs(Math.sin(e.phase)) * 0.12 * run; e.body.rotation.z = Math.sin(e.phase) * 0.16 * run; e.body.scale.set(puff * (1 + e.punch * 0.3), puff * (1 - e.punch * 0.25), puff * (1 + e.punch * 0.3)); e.feet.forEach((f, n) => { f.position.z = Math.sin(e.phase + n * Math.PI) * 0.2 * run; });
    }
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i], o = s.m.position; s.life -= dt; s.v.y -= s.drop * dt; let end = s.life <= 0; const n = Math.ceil(s.v.length() * dt / 0.4);
      for (let j = 0; j < n && !end; j++) { o.addScaledVector(s.v, dt / n); if (solidAt(o.x, o.y, o.z)) end = true; else for (const e of S.ents.values()) if (e.root.position.distanceTo(o) < 0.8 * KINDS[e.kind].size) { end = true; break; } }
      if (end) { if (!WEAPONS[s.w].blast) burst(o, 4, [WEAPONS[s.w].color], 4, 0.5); scene.remove(s.m); shots.splice(i, 1); }
    }
    for (let i = flashes.length - 1; i >= 0; i--) { const f = flashes[i]; f.life -= dt; const k = 1 - f.life / f.t; if (k >= 1) { scene.remove(f.m); f.m.material.dispose(); flashes.splice(i, 1); continue; } f.m.scale.setScalar(f.r * (1 - (1 - k) ** 3)); f.m.material.opacity = 0.75 * (1 - k); }
    dust.forEach((d, i) => { d.life = Math.max(0, d.life - dt); d.v.y -= 18 * dt; d.p.addScaledVector(d.v, dt); if (d.p.y < 0.1) { d.p.y = 0.1; d.v.multiplyScalar(0.5); d.v.y *= -0.6; } O.position.copy(d.p); O.rotation.set(d.life * 9, i, d.life * 7); O.scale.setScalar(d.s * Math.min(1, d.life * 3)); O.updateMatrix(); bits.setMatrixAt(i, O.matrix); }); bits.instanceMatrix.needsUpdate = true;
  };
  S.shakeCam = dt => { S.shake = Math.max(0, S.shake - dt * 2.2); const k = S.shake * S.shake * 0.35; camera.position.x += (Math.random() - .5) * k; camera.position.y += (Math.random() - .5) * k; };

  WEAPONS.forEach((w, i) => { const b = document.createElement('button'); b.style.setProperty('--c', w.color); b.textContent = i + 1; b.title = w.name; b.setAttribute('aria-label', w.name); b.onclick = () => { S.pick(i); b.blur(); }; $('guns').append(b); });
  const add = (text, fn) => { const b = document.createElement('button'); b.textContent = text; b.onclick = () => { fn(); b.blur(); }; $('spawner').append(b); };
  S.special(false);
  KINDS.forEach((k, i) => add(k.name, () => S.spawn(i))); add('5 Turnlings', () => S.spawn(0, 5)); add('Wild wave', () => S.spawn(0, 10, true)); add('Boss', () => { send({ t: 'boss' }); $('spawner').hidden = true; }); add('Clear all', () => send({ t: 'clear' }));
  $('btnSpawn').onclick = e => { $('spawner').hidden = !$('spawner').hidden; e.currentTarget.blur(); };
  return S;
}
