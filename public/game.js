import * as THREE from 'three';
import { createBossView } from './bossview.js';
import { createPigRoom, makeChair } from './pigroom.js';
import { makePlush } from './plush.js';
import { createSandbox } from './sandbox-view.js';
import { createMod } from './mod.js';
import { makeGecko } from './gecko.js';
import { cyls, caps, boxes, ARENA, RIM_TOP, HALF, newBody, step, solidAt, inHall, roomBoxes, cameraBack, crossDoor, SHIFT, HALL } from './world.js';

const $ = id => document.getElementById(id);
const COLORS = ['#7cf2c4', '#ff8fb8', '#6fb7ff', '#c79bff', '#ff8a5c', '#b8e65c', '#f4ead8', '#3fc9c9'];
const NAME_A = ['Bouncy', 'Zippy', 'Wobbly', 'Sneaky', 'Turbo', 'Fuzzy', 'Mighty', 'Loopy', 'Cosmic', 'Sleepy', 'Jumpy', 'Silly'];
const NAME_B = ['Noodle', 'Pickle', 'Waffle', 'Button', 'Biscuit', 'Comet', 'Pebble', 'Muffin', 'Rocket', 'Sprout', 'Nugget', 'Turnip'];
const pick = a => a[Math.floor(Math.random() * a.length)];
const store = { get(k) { try { return localStorage.getItem('sproingo.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('sproingo.' + k, v); } catch {} } };
let isTouch = matchMedia('(pointer: coarse)').matches;

// ------------------------------------------------------------------ scene
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: !isTouch, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.5 : 2));
const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#6b4a8f', 35, 120);
const camera = new THREE.PerspectiveCamera(72, 1, 0.08, 400);
scene.add(new THREE.HemisphereLight('#c9d4ff', '#5a3a6e', 2.1));
const moonLight = new THREE.DirectionalLight('#ffe2b8', 2.2);
moonLight.position.set(30, 50, 20); scene.add(moonLight);

const lam = (color, extra) => new THREE.MeshLambertMaterial({ color, ...extra });
const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); scene.add(m); return m; };
const bouncers = [];

function buildScene() {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 p;void main(){float h=clamp(p.y,0.,1.);vec3 c=mix(vec3(.93,.47,.42),vec3(.36,.2,.5),smoothstep(0.,.28,h));c=mix(c,vec3(.08,.05,.2),smoothstep(.2,.85,h));gl_FragColor=vec4(c,1.);}'
  }));
  scene.add(sky);
  const stars = [];
  for (let i = 0; i < 350; i++) { const a = Math.random() * 6.28, y = 0.25 + Math.random() * 0.75, r = Math.sqrt(1 - y * y); stars.push(Math.cos(a) * r * 280, y * 280, Math.sin(a) * r * 280); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(stars, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff3d6', size: 2, sizeAttenuation: false, fog: false })));
  add(new THREE.SphereGeometry(16, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffe9bf', fog: false }), 130, 120, 180);

  // Ground, painted on a small canvas
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const g = cv.getContext('2d');
  g.fillStyle = '#4f9a78'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { g.fillStyle = pick(['#458c6e', '#5aa884', '#52a07b', '#3f8168']); g.beginPath(); g.ellipse(Math.random() * 512, Math.random() * 512, 4 + Math.random() * 16, 3 + Math.random() * 9, Math.random() * 3, 0, 7); g.fill(); }
  g.strokeStyle = '#d9b98a'; g.lineWidth = 22; g.beginPath(); g.arc(256, 256, 118, 0, 7); g.stroke();
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const ground = add(new THREE.CircleGeometry(ARENA + 1, 64), lam('#fff', { map: tex }), 0, 0, 0); ground.rotation.x = -Math.PI / 2;

  // Rock rim
  const rimGeo = new THREE.DodecahedronGeometry(1, 0), rim = new THREE.InstancedMesh(rimGeo, lam('#7b5c93', { flatShading: true }), 150), M = new THREE.Object3D();
  for (let i = 0; i < 150; i++) {
    const lvl = i % 2, a = i / 150 * Math.PI * 2;
    M.position.set(Math.cos(a) * (ARENA + 2.2), lvl ? RIM_TOP - 2 : 1.4, Math.sin(a) * (ARENA + 2.2));
    M.rotation.set(i, i * 2, i * 3); M.scale.setScalar(2.6 + (i * 7 % 5) * 0.22); M.updateMatrix(); rim.setMatrixAt(i, M.matrix);
  }
  scene.add(rim);

  const stem = lam('#f3dcc0'), gill = lam('#d8a98f'), teal = lam('#2f9fa8'), coral = lam('#ff6b57', { emissive: '#6b1712' }), dot = lam('#fff1d0');
  const rock = lam('#8d7198', { flatShading: true }), plank = lam('#c98f5a'), log = lam('#94603f'), block = lam('#6f7fc4');
  const gems = ['#8ff0ff', '#ffa6e0', '#c6a5ff'].map(c => lam(c, { flatShading: true, emissive: c, emissiveIntensity: 0.25 }));
  cyls.forEach((c, i) => {
    const h = c.y1 - c.y0, y = c.y0 + h / 2;
    if (c.kind === 'stem') add(new THREE.CylinderGeometry(c.r * 0.94, c.r, h - 0.3, 14), stem, c.x, y - 0.15, c.z);
    if (c.kind === 'rock') add(new THREE.CylinderGeometry(c.r, c.r * 1.02, h, 9), rock, c.x, y, c.z);
    if (c.kind === 'crystal') add(new THREE.CylinderGeometry(c.r * 0.82, c.r, h, 6), gems[i % 3], c.x, y, c.z).rotation.y = i;
  });
  // Mushroom tops: flat enough to run on, with a rounded lip
  const capShape = [[0, 0], [0.9, 0], [0.97, -0.08], [1, -0.28], [0.95, -0.5], [0.8, -0.42], [0, -0.3]].map(p => new THREE.Vector2(p[0], p[1]));
  for (const c of caps) {
    const grp = new THREE.Group(); grp.position.set(c.x, c.y, c.z); scene.add(grp);
    const prof = capShape.map(p => new THREE.Vector2(p.x * c.r, p.y * Math.min(2, c.r * 0.6))).reverse();
    const top = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), c.bouncy ? coral : teal); grp.add(top);
    const under = new THREE.Mesh(new THREE.CircleGeometry(c.r * 0.82, 24), gill); under.rotation.x = Math.PI / 2; under.position.y = -0.52 * Math.min(2, c.r * 0.6); grp.add(under);
    for (let k = 0; k < 7; k++) {
      const a = k * 2.4, d = c.r * (0.25 + (k % 3) * 0.25), s = new THREE.Mesh(new THREE.CircleGeometry(c.r * (0.07 + (k % 2) * 0.05), 14), dot);
      s.rotation.x = -Math.PI / 2; s.position.set(Math.cos(a) * d, 0.015, Math.sin(a) * d); grp.add(s);
    }
    if (c.bouncy) bouncers.push({ c, grp, t: 0 });
  }
  const mats = { plank, log, block };
  for (const b of boxes) {
    add(new THREE.BoxGeometry(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0), mats[b.kind], (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2);
    if (b.kind === 'arch' || b.kind === 'door') { scene.children.at(-1).visible = false; continue; }
    if (b.kind === 'plank') for (let x = b.x0 + 1; x < b.x1; x += 1.25) add(new THREE.BoxGeometry(0.07, 0.03, b.z1 - b.z0), log, x, b.y1 + 0.01, (b.z0 + b.z1) / 2);
  }
  // Grass tufts and floating spores
  const tuft = new THREE.InstancedMesh(new THREE.ConeGeometry(0.12, 0.6, 4), lam('#79c994'), 500);
  for (let i = 0; i < 500; i++) { const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * 45; M.position.set(Math.cos(a) * d, 0.25, Math.sin(a) * d); M.rotation.set((Math.random() - .5) * .6, a, (Math.random() - .5) * .6); M.scale.setScalar(0.6 + Math.random()); M.updateMatrix(); tuft.setMatrixAt(i, M.matrix); }
  scene.add(tuft);
  const sp = []; for (let i = 0; i < 160; i++) sp.push((Math.random() - .5) * 85, 1 + Math.random() * 14, (Math.random() - .5) * 85);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const spores = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#ffe59a', size: 0.14, transparent: true, opacity: 0.8 })); scene.add(spores);
  return spores;
}
const spores = buildScene();

// ------------------------------------------------------------------ characters
const G = { blob: new THREE.CircleGeometry(0.5, 18) };
const MAT = { blob: new THREE.MeshBasicMaterial({ color: '#130a26', transparent: true, opacity: 0.4, depthWrite: false }) };

function label(text) {
  const c = document.createElement('canvas'); c.width = 384; c.height = 48; const g = c.getContext('2d');
  g.font = '600 28px "Trebuchet MS",sans-serif'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#251640'; g.strokeText(text, 192, 34); g.fillStyle = '#fff6e6'; g.fillText(text, 192, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: true, transparent: true })); s.scale.set(3.6, 0.45, 1); s.position.y = 1.45; return s;
}
const V = () => new THREE.Vector3(), tmp = V(), tmp2 = V();

class Critter {
  constructor(name, color, mine) {
    this.base = new THREE.Color(COLORS[color]); this.phase = Math.random() * 6; this.it = false; this.speed = 0; this.squash = 0; this.size = 1; this.lift = 0;
    const g = makeGecko(this.base); this.root = g.root; this.head = g.head; this.tail = g.tail; this.arms = g.arms; this.skins = g.skins; this.bulbMat = g.tip;
    scene.add(this.root);
    this.blob = new THREE.Mesh(G.blob, MAT.blob); this.blob.rotation.x = -Math.PI / 2; scene.add(this.blob);
    if (!mine) this.rename(name);
  }
  rename(name) {
    if (this.shown === name) return; this.shown = name;
    if (this.tag) { this.root.remove(this.tag); this.tag.material.map.dispose(); this.tag.material.dispose(); }
    this.tag = label(name); this.root.add(this.tag);
  }
  hold(on) {
    if (on === !!this.toy) return; if (!on) { this.arms[1].mitt.remove(this.toy); this.toy = null; return; }
    this.toy = makePlush(); this.toy.position.set(0, 0.1, 0.04); this.arms[1].mitt.add(this.toy);
  }
  // The Piggy Police time-out chair
  sit(on) { if (on === !!this.chair) return; if (on) { this.chair = makeChair(); this.root.add(this.chair); } else { this.root.remove(this.chair); this.chair = null; } }
  setIt(on) {
    this.it = on; for (const m of this.skins) { m.color.set(on ? '#ffd15c' : this.base); m.emissive.set(on ? '#b04c0c' : '#000'); } this.bulbMat.emissive.set(on ? '#ff5a2c' : '#000');
  }
  // state: climbing / grounded, wall direction for the hands while climbing
  update(dt, x, y, z, yaw, climb, ground, firstPerson, pitch = 0) {
    const r = this.root, vx = (x - r.position.x) / dt, vy = (y + this.lift - r.position.y) / dt, vz = (z - r.position.z) / dt;
    const sp = Math.min(16, Math.hypot(vx, climb ? vy : 0, vz)); this.speed += (sp - this.speed) * Math.min(1, dt * 10);
    const size = firstPerson ? 1 : this.size; this.lift = (size - 1) * HALF; r.scale.setScalar(size); r.position.set(x, y + this.lift, z);
    r.rotation.y += Math.atan2(Math.sin(yaw - r.rotation.y), Math.cos(yaw - r.rotation.y)) * Math.min(1, dt * 16);
    if (firstPerson) r.rotation.y = yaw;
    this.phase += dt * (2 + this.speed * 1.15);
    if (ground && !this.wasGround) this.squash = 1; this.wasGround = ground; this.squash = Math.max(0, this.squash - dt * 5);
    const run = Math.min(1, this.speed / 5), sq = this.squash * 0.25;
    this.head.visible = !firstPerson; this.blob.visible = true;
    this.head.position.y = ground ? Math.abs(Math.sin(this.phase)) * 0.14 * run - sq * 0.4 : 0;
    this.head.rotation.x = climb ? -0.25 : run * 0.22; this.head.rotation.z = Math.sin(this.phase) * 0.1 * run;
    this.head.scale.set(1 + sq, 1 - sq + Math.sin(this.phase * 0.7) * 0.02, 1 + sq);
    if (this.chair) { this.wiggle = Math.max(0, (this.wiggle || 0) - dt * 3); this.head.position.y = 0.1; this.head.rotation.x = 0; this.head.rotation.z = Math.sin(performance.now() / 45) * (0.03 + 0.2 * this.wiggle); this.chair.rotation.z = -this.head.rotation.z * 0.5; }
    this.tail.rotation.y = Math.sin(this.phase * 0.8) * (0.12 + 0.25 * run); this.tail.rotation.x = ground ? 0 : 0.25;
    for (const a of this.arms) {
      const p = this.phase + (a.side > 0 ? Math.PI : 0), s = Math.sin(p), c = Math.cos(p);
      if (climb) tmp.set(a.side * 0.42, 0.35 + s * 0.4 * run + (firstPerson ? 0.35 : 0), firstPerson ? 0.4 : 0.5);
      else if (ground) tmp.set(a.side * (0.72 - 0.1 * run), -0.42 + Math.max(0, s) * 0.55 * run, 0.12 + c * 0.75 * run);
      else tmp.set(a.side * 0.95, 0.45 + s * 0.08, 0.25);
      if (firstPerson && !climb) { tmp.y += 0.3; tmp.z += 0.95; tmp.x *= 0.85; }
      if (this.gun && a.side < 0 && !climb) tmp.set(firstPerson ? -0.4 : -0.95, firstPerson ? 0.12 : 0.1, firstPerson ? 0.75 : 0.35);
      if (this.toy && a.side > 0 && !climb) tmp.set(firstPerson ? 0.55 : 0.9, (firstPerson ? -0.12 : 0) + Math.abs(Math.sin(this.phase)) * 0.06 * run, firstPerson ? 0.95 : 0.35);
      if (this.chair) tmp.set(a.side * 0.5, -0.12, 0.12);
      a.at.lerp(tmp, Math.min(1, dt * 18)); a.mitt.position.copy(a.at);
      a.coil.position.set(a.side * (firstPerson ? 0.5 : 0.34), firstPerson ? -0.2 : 0.02 + this.head.position.y, 0.05);
      const len = Math.max(0.1, a.coil.position.distanceTo(a.at)); a.coil.scale.set(1, 1, len); a.mitt.rotation.x = climb ? -1.35 : this.toy && a.side > 0 ? 0 : this.gun && a.side < 0 ? -pitch - (firstPerson ? 0 : 0.08) : ground ? 0.1 : -0.6;
      r.updateMatrixWorld(); a.coil.lookAt(tmp2.copy(a.at).applyMatrix4(r.matrixWorld));
    }
    const hall = inHall({ x }); let fy = 0; for (const c of hall ? [] : caps) if (y - HALF > c.y - 0.2 && c.y > fy && (x - c.x) ** 2 + (z - c.z) ** 2 < c.r ** 2) fy = c.y;
    for (const b of hall ? roomBoxes : boxes) if (y - HALF > b.y1 - 0.2 && b.y1 > fy && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) fy = b.y1;
    for (const c of hall ? [] : cyls) if (y - HALF > c.y1 - 0.2 && c.y1 > fy && (x - c.x) ** 2 + (z - c.z) ** 2 < c.r ** 2) fy = c.y1;
    this.blob.position.set(x, fy + 0.04, z); this.blob.scale.setScalar(Math.max(0.3, 1.2 - (y - fy) * 0.07) * size);
  }
  remove() { scene.remove(this.root, this.blob); for (const m of this.skins) m.dispose(); this.bulbMat.dispose(); if (this.tag) { this.tag.material.map.dispose(); this.tag.material.dispose(); } }
}

// ------------------------------------------------------------------ sound
let ac, muted = store.get('mute') === '1';
function wake() { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch {} }
function beep(f0, f1, t, type = 'sine', vol = 0.12, delay = 0) {
  if (!ac || muted) return; const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + delay;
  o.type = type; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(f1, n + t); g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(0.001, n + t);
  o.connect(g).connect(ac.destination); o.start(n); o.stop(n + t);
}
function noise(vol) {
  if (!ac || muted) return; const n = ac.sampleRate * 0.7 | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = vol; s.connect(f).connect(g).connect(ac.destination); s.start(); beep(110, 35, 0.5, 'sine', vol);
}
const sfx = { jump: () => beep(240, 520, 0.14), bounce: () => { beep(140, 900, 0.35, 'triangle', 0.18); beep(280, 1300, 0.3, 'sine', 0.06, 0.04); }, grab: () => beep(180, 120, 0.07, 'square', 0.05),
  tag: () => { beep(700, 180, 0.3, 'sawtooth', 0.1); }, got: () => { beep(500, 900, 0.12, 'triangle', 0.16); beep(900, 1400, 0.16, 'triangle', 0.16, 0.1); }, round: () => [392, 523, 659].forEach((f, i) => beep(f, f, 0.18, 'triangle', 0.13, i * 0.13)) };

// ------------------------------------------------------------------ game state
const me = { id: 0, body: newBody(0, 1, 21), critter: null, yaw: 0, pitch: -0.15, first: store.get('first') === '1' };
const others = new Map();            // id -> {critter, snaps[]}
let roster = new Map(), playing = false, ws = null, session = null, snap = null, sendT = 0, retry = 0, retryTimer = 0, bigTimer = 0;
const keys = new Set();
const stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, look = new Map();
let jumpHeld = false, jumpTap = false, grabTouch = false, grabMouse = false;

function big(html, small = '', ms = 2200) { const b = $('big'); b.textContent = html; if (small) { const s = document.createElement('small'); s.textContent = small; b.append(s); } b.classList.add('on'); clearTimeout(bigTimer); bigTimer = setTimeout(() => b.classList.remove('on'), ms); }
function feed(text) { const d = document.createElement('div'); d.textContent = text; $('feed').append(d); while ($('feed').children.length > 3) $('feed').firstChild.remove(); setTimeout(() => d.remove(), 4000); }
const nameOf = id => id === me.id ? 'You' : roster.get(id)?.name || 'Someone';

let wantBox = false;
function connect(room) {
  clearTimeout(retryTimer);
  $('status').textContent = 'Connecting... a sleeping server can take about a minute to wake up.';
  const sock = ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
  sock.onopen = () => sock.send(JSON.stringify({ t: 'join', name: look1.name, color: look1.color, room, box: wantBox, gift: store.get('gift') || '', plush: store.get('plush') === '0' ? 0 : 1 }));
  sock.onmessage = e => { if (ws === sock) onMsg(JSON.parse(e.data)); };
  sock.onclose = e => {
    if (ws !== sock) return; ws = null;
    if (e.code === 4001 || e.code === 4002) { leave(e.code === 4001 ? 'You were removed from the room.' : 'Disconnected.'); return; }
    if (!session && retry > 20) { $('status').textContent = 'Could not reach the server. Check your internet and press Play again.'; retry = 0; return; }
    if (session === 'refused') return;
    retry++; if (playing) big('Reconnecting...', '', 60000);
    retryTimer = setTimeout(() => connect(session ? session.room : room), Math.min(5000, 800 * retry));
  };
}

function leave(why) {
  playing = false; session = null; mod.close(); pig.leave(); bossView.reset(); sand.enter(false); document.exitPointerLock?.(); for (const o of others.values()) o.critter.remove(); others.clear();
  me.critter?.remove(); me.critter = null; demo.root.visible = demo.blob.visible = true; $('hud').hidden = true; $('menu').hidden = false; $('status').textContent = why;
}
const sand = createSandbox({ scene, camera, me, feed, big, beep, noise, send: m => send(m) });
const send = m => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };
const pig = createPigRoom({ who: id => id === me.id ? me.critter : others.get(id)?.critter, nameOf: id => nameOf(id), players: () => [...roster].filter(([id]) => id !== me.id).map(([id, r]) => ({ id, name: r.name + (r.bot ? ' (bot)' : '') })), scene, camera, renderer, me, sand, feed, big, beep, store, send: m => send(m), critters: () => [...(me.critter ? [[me.critter, roster.get(me.id)?.gear || 0]] : []), ...[...others].map(([id, o]) => [o.critter, roster.get(id)?.gear || 0])] });
const bossView = createBossView({ scene, me, feed, big, beep, send: m => send(m), who: id => id === me.id ? me.critter : others.get(id)?.critter, nameOf: id => nameOf(id), earn: n => pig.earn(n) });
pig.other = bossView.near;
const mod = createMod({ me, send, players: () => [...roster].map(([id, r]) => ({ id, name: r.name + (id === me.id ? ' (me)' : r.bot ? ' (bot)' : '') })) });

const setName = n => { look1.name = n; store.set('name', n); $('name').value = n; };
function onMsg(m) {
  if (m.t === 'no') {
    // After a server restart our old room is gone, so fall back to a fresh one
    if (playing) { const priv = session.isPrivate; const s = ws; ws = null; s.close(); connect(priv ? 'NEW' : ''); if (priv) feed('The room closed, so this is a new one. Share the new code.'); return; }
    session = 'refused'; $('status').textContent = m.why; ws.close(); session = null; ws = null; return;
  }
  if (m.t === 'hi') {
    session = { room: m.room, isPrivate: m.isPrivate }; retry = 0; me.id = m.id; if (m.gift) { store.set('gift', m.room); plushButton(); } if (m.why) { feed(m.why); setName(m.name); } me.body = newBody(...m.pos); me.body.gravMul = m.grav; me.frozen = false; mod.rejoin(); me.yaw = Math.atan2(-m.pos[0], -m.pos[2]);
    for (const o of others.values()) o.critter.remove(); others.clear();
    me.critter?.remove(); me.critter = new Critter(look1.name, look1.color, true); roster = new Map();
    $('btnCode').textContent = 'Room ' + m.room; playing = true; $('menu').hidden = true; $('hud').hidden = false; $('status').textContent = '';
    wantBox = m.box; bossView.reset(); sand.enter(m.box); pig.join(m.pig); showTouch(); resize(); announce(m.mode);
  } else if (['ents', 'shot', 'boom', 'pop', 'push', 'ko', 'full'].includes(m.t)) sand.message(m, performance.now());
  else if (['bossin', 'boss', 'food', 'carry', 'fed', 'windup', 'stomp', 'bossout'].includes(m.t)) bossView.message(m, performance.now());
  else if (['scan', 'blocked', 'pigfx', 'arrest', 'jail', 'free', 'say'].includes(m.t)) pig.message(m, performance.now());
  else if (m.t === 'roster') {
    roster = new Map(m.ps.map(([id, name, color, bot, plush, gear]) => [id, { name, color, bot, plush, gear }])); mod.refresh();
    for (const [id, o] of others) if (!roster.has(id)) { o.critter.remove(); others.delete(id); }
    me.critter.hold(!!roster.get(me.id)?.plush);
    for (const [id, r] of roster) others.get(id)?.critter.rename(r.name + (r.bot ? ' (bot)' : ''));
    for (const [id, r] of roster) if (id !== me.id && !others.has(id)) others.set(id, { critter: new Critter(r.name + (r.bot ? ' (bot)' : ''), r.color, false), snaps: [] });
    for (const [id, r] of roster) others.get(id)?.critter.hold(!!r.plush);
  } else if (m.t === 'snap') {
    snap = m; const now = performance.now();
    for (const p of m.ps) {
      const it = !!(p[5] & 1);
      if (p[0] === me.id) { me.it = it; me.critter.size = p[7]; me.hp = p[8]; me.jailed = !!(p[5] & 16); me.critter.sit(me.jailed); sand.arm(me.critter, sand.on ? sand.weapon : -1); if (me.critter.it !== it) me.critter.setIt(it); continue; }
      const o = others.get(p[0]); if (!o) continue; o.critter.size = p[7]; o.critter.sit(!!(p[5] & 16)); sand.arm(o.critter, sand.on ? p[9] : -1);
      o.snaps.push({ at: now, x: p[1], y: p[2], z: p[3], r: p[4], f: p[5] }); if (o.snaps.length > 12) o.snaps.shift();
      if (o.critter.it !== it) o.critter.setIt(it); o.critter.root.visible = o.critter.blob.visible = !(p[5] & 8);
    }
    drawHud();
  } else if (m.t === 'tp') { const b = me.body; [b.x, b.y, b.z] = m.p; b.vx = b.vy = b.vz = 0; }
  else if (m.t === 'admin') mod.answer(m.ok);
  else if (m.t === 'named') { pig.join(false); setName(m.name); feed('The room owner changed your name to ' + m.name); }
  else if (m.t === 'world') { me.body.gravMul = m.grav; feed(m.grav < 1 ? 'Low gravity!' : m.grav > 1 ? 'Heavy gravity!' : 'Gravity is back to normal'); }
  else if (m.t === 'fz') { me.frozen = m.on; big(m.on ? 'Frozen!' : 'Unfrozen!', '', 1500); }
  else if (m.t === 'round') announce(m.mode);
  else if (m.t === 'tag') {
    if (m.who === me.id) { big("You're glowing!", m.by ? nameOf(m.by) + ' got you. Go tag someone!' : 'Go tag someone!'); sfx.tag(); navigator.vibrate?.(120); }
    else if (m.by === me.id) { big('Got ' + nameOf(m.who) + '!', '+10 points', 1300); sfx.got(); pig.earn(10); navigator.vibrate?.(40); }
    if (m.by) feed(`${nameOf(m.by)} tagged ${nameOf(m.who)}`);
  } else if (m.t === 'end') {
    const top = m.rank[0], place = m.rank.findIndex(r => r[0] === me.id) + 1;
    big(top[0] === me.id ? 'You won the round!' : nameOf(top[0]) + ' wins!', `${top[1]} points. You finished number ${place}. Next round soon.`, 7000); sfx.round();
  }
}
function announce(mode) {
  if (mode === 'box') big('Sandbox', 'Spawn veggie creatures, then blast, bounce and bubble them.', 3500);
  else if (mode === 'classic') big('Hot Glow', 'One player glows. Tag someone to pass it on.', 3500); else big('Glow Spread', 'Everyone tagged joins the glowing team. Last one out wins big.', 3500);
  sfx.round();
}
let hudT = 0;
function drawHud() {
  const s = Math.max(0, snap.left); $('clock').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  $('mode').textContent = snap.phase === 'break' ? 'Next round' : snap.mode === 'classic' ? 'Hot Glow' : 'Glow Spread';
  $('role').textContent = me.it ? 'CHASE' : 'RUN'; $('role').className = me.it ? 'it' : '';
  if (sand.on) { $('mode').textContent = 'Sandbox'; const n = snap.ps.find(p => p[0] === me.id)?.[6] || 0; $('clock').textContent = n + (n === 1 ? ' pop' : ' pops'); $('role').textContent = 'Health ' + me.hp; $('role').className = me.hp < 40 ? 'it' : ''; }
  if (performance.now() - hudT < 400) return; hudT = performance.now();
  $('scores').replaceChildren(...[...snap.ps].sort((a, b) => b[6] - a[6]).map(p => {
    const li = document.createElement('li'), i = document.createElement('i'), b = document.createElement('b'), r = roster.get(p[0]);
    if (p[0] === me.id) li.className = 'me'; i.style.background = p[5] & 1 ? '#ffd15c' : COLORS[r?.color || 0]; b.textContent = p[6]; li.append(i, nameOf(p[0]), b); return li;
  }));
}

// ------------------------------------------------------------------ controls
const canvas = $('view');
const turn = (dx, dy, k) => { me.yaw -= dx * k; me.pitch = Math.max(-1.35, Math.min(1.2, me.pitch - dy * k)); };
addEventListener('keydown', e => {
  if (!playing || e.target.tagName === 'INPUT') return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.repeat) return; keys.add(e.code);
  if (e.code === 'Space') jumpTap = true; if (e.code === 'KeyV') toggleCam(); if (e.code === 'KeyG') pig.act(); if (sand.on) sandKey(e.code); if (e.code === 'KeyM') toggleMute();
});
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'KeyF') sand.hold = false; });
function sandKey(c) {
  if (/^Digit[1-5]$/.test(c)) sand.pick(+c[5] - 1); else if (c === 'KeyF') sand.hold = true;
  else if (c === 'KeyE') { $('spawner').hidden = !$('spawner').hidden; if (!$('spawner').hidden) document.exitPointerLock?.(); }
  else { const k = ['KeyZ', 'KeyX', 'KeyC', 'KeyT', 'KeyB'].indexOf(c); if (k >= 0) sand.spawn(k); }
}
// In the sandbox left click fires and right click grabs. In tag any click grabs.
addEventListener('mousedown', e => { if (document.pointerLockElement !== canvas) return; if (sand.on && e.button === 0) sand.hold = true; else grabMouse = true; });
addEventListener('mouseup', e => { if (sand.on && e.button === 0) sand.hold = false; else grabMouse = false; });
addEventListener('wheel', e => { if (playing && sand.on && !e.target.closest?.('#mod')) sand.pick(sand.weapon + Math.sign(e.deltaY)); }, { passive: true });
addEventListener('blur', () => { keys.clear(); grabMouse = grabTouch = jumpHeld = sand.hold = false; look.clear(); endStick(); });
document.addEventListener('mousemove', e => { if (document.pointerLockElement === canvas) turn(e.movementX, e.movementY, 0.0024); });
document.addEventListener('pointerlockchange', helpText);
addEventListener('contextmenu', e => { if (playing) e.preventDefault(); });
addEventListener('gesturestart', e => e.preventDefault());

function showTouch() { $('touch').hidden = !isTouch; $('cross').hidden = !sand.on && (isTouch || !me.first); helpText(); }
function helpText() { const h = $('help'); h.hidden = isTouch || document.pointerLockElement === canvas; h.textContent = sand.on ? 'Click to play. Click or F fires, 1 to 4 picks a blaster, right click or Shift climbs. Spawn with Z X C T B, or E for the menu' : 'Click to play. WASD move, mouse look, Space jump, hold click or Shift to grab and climb, V view, Esc frees the mouse'; }

canvas.addEventListener('pointerdown', e => {
  if (!playing) return; wake();
  if (e.pointerType === 'touch') {
    if (!isTouch) { isTouch = true; showTouch(); }
    canvas.setPointerCapture(e.pointerId);
    if (e.clientX < innerWidth * 0.45 && stick.id === null) {
      stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY;
      Object.assign($('stick').style, { left: e.clientX - 60 + 'px', top: e.clientY - 60 + 'px', bottom: 'auto' });
    } else look.set(e.pointerId, [e.clientX, e.clientY]);
  } else {
    if (isTouch) { isTouch = false; showTouch(); }
    if (document.pointerLockElement !== canvas) { look.set(e.pointerId, [e.clientX, e.clientY]); try { canvas.requestPointerLock()?.catch?.(() => {}); } catch {} }
  }
});
addEventListener('pointermove', e => {
  if (e.pointerId === stick.id) {
    let x = (e.clientX - stick.ox) / 50, y = (e.clientY - stick.oy) / 50; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    stick.x = x; stick.y = y; $('stick').firstElementChild.style.transform = `translate(${x * 42}px,${y * 42}px)`;
  } else if (look.has(e.pointerId) && document.pointerLockElement !== canvas) {
    const l = look.get(e.pointerId); turn(e.clientX - l[0], e.clientY - l[1], 0.0062); look.set(e.pointerId, [e.clientX, e.clientY]);
  }
});
function endStick() { stick.id = null; stick.x = stick.y = 0; $('stick').firstElementChild.style.transform = ''; $('stick').removeAttribute('style'); }
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => { if (e.pointerId === stick.id) endStick(); look.delete(e.pointerId); });
// The jump and grab buttons also turn the camera if you slide your thumb on them
function touchButton(el, down, up) {
  el.addEventListener('pointerdown', e => { e.preventDefault(); wake(); el.setPointerCapture(e.pointerId); el.classList.add('down'); look.set(e.pointerId, [e.clientX, e.clientY]); down(); });
  for (const ev of ['pointerup', 'pointercancel']) el.addEventListener(ev, () => { el.classList.remove('down'); up(); });
}
touchButton($('tJump'), () => { jumpTap = jumpHeld = true; }, () => { jumpHeld = false; });
touchButton($('tFire'), () => { sand.hold = true; }, () => { sand.hold = false; });
touchButton($('tGrab'), () => { grabTouch = true; }, () => { grabTouch = false; });

function toggleCam() { me.first = !me.first; store.set('first', me.first ? '1' : '0'); showTouch(); }
function toggleMute() { muted = !muted; store.set('mute', muted ? '1' : '0'); $('btnMute').textContent = muted ? 'Sound off' : 'Sound on'; }
$('btnMute').textContent = muted ? 'Sound off' : 'Sound on';
$('btnCam').onclick = e => { toggleCam(); e.currentTarget.blur(); }; $('btnMute').onclick = e => { toggleMute(); e.currentTarget.blur(); };
$('btnCode').onclick = async e => {
  e.currentTarget.blur(); const link = `${location.origin}/?room=${session.room}`;
  try { if (isTouch && navigator.share) await navigator.share({ title: 'SPROINGO', text: 'Play tag with me!', url: link }); else { await navigator.clipboard.writeText(link); feed('Invite link copied'); } }
  catch (err) { if (err.name !== 'AbortError') feed('Tell friends the code: ' + session.room); }
};

// ------------------------------------------------------------------ menu
const savedColor = Number(store.get('color')), savedName = store.get('name');
const look1 = { name: savedName || `${pick(NAME_A)} ${pick(NAME_B)}`, color: savedColor >= 0 && savedColor < 8 ? savedColor : 0 };
$('name').value = look1.name;
$('name').oninput = () => { look1.name = $('name').value.trim(); };
$('name').onkeydown = e => { if (e.key === 'Enter') $('name').blur(); };
$('dice').onclick = () => { look1.name = `${pick(NAME_A)} ${pick(NAME_B)}`; store.set('name', look1.name); $('name').value = look1.name; };
let demo = new Critter('', look1.color, true);
COLORS.forEach((c, i) => {
  const b = document.createElement('button'); b.style.background = c; b.setAttribute('aria-label', 'Color ' + (i + 1)); b.setAttribute('aria-pressed', i === look1.color);
  b.onclick = () => { look1.color = i; store.set('color', i); [...$('colors').children].forEach((x, k) => x.setAttribute('aria-pressed', k === i)); demo.remove(); demo = new Critter('', i, true); };
  $('colors').append(b);
});
function start(room) { wake(); $('name').blur(); if (!look1.name) $('dice').click(); store.set('name', look1.name); session = null; retry = 0; if (ws) { const s = ws; ws = null; s.close(); } connect(room); }
$('play').onclick = () => start('');
$('make').onclick = () => start('NEW');
$('joinForm').onsubmit = e => { e.preventDefault(); const c = $('code').value.trim().toUpperCase(); if (/^([A-Z]{4}|\d{6})$/.test(c)) { $('code').blur(); start(c); } else $('status').textContent = 'Room codes are 4 letters.'; };
for (const b of $('modes').children) b.onclick = () => { wantBox = b.dataset.box === '1'; for (const x of $('modes').children) x.setAttribute('aria-pressed', x === b); };
function plushButton() { const b = $('plush'); b.hidden = !store.get('gift'); b.textContent = store.get('plush') === '0' ? 'Plushie: off' : 'Plushie: on'; }
$('plush').onclick = () => { store.set('plush', store.get('plush') === '0' ? '1' : '0'); plushButton(); };
plushButton();
const invited = new URLSearchParams(location.search).get('room');
if (invited && /^([a-z]{4}|\d{6})$/i.test(invited)) { $('code').value = invited.toUpperCase(); $('play').textContent = 'Join room ' + invited.toUpperCase(); $('play').onclick = () => start(invited); }

// ------------------------------------------------------------------ main loop
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 84 : 72; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
const STEP = 1 / 60; let last = performance.now(), acc = 0, camDist = 4.6;
const prev = { x: 0, y: 0, z: 0 };

function control() {
  const k = c => keys.has(c) ? 1 : 0;
  const side = stick.x + k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft'), fwd = -stick.y + k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown');
  const s = Math.sin(me.yaw), c = Math.cos(me.yaw);
  if (me.jailed && jumpTap) { send({ t: 'wiggle' }); me.critter.wiggle = 1; beep(200, 320, 0.06, 'square', 0.05); }
  if (me.frozen || me.jailed) { jumpTap = false; return { mx: 0, mz: 0, jump: false, grab: false }; }
  const inp = { speed: (me.speed || 1) * (me.zoom > performance.now() ? 1.4 : 1), mx: s * fwd - c * side, mz: c * fwd + s * side, jump: jumpTap, grab: grabMouse || grabTouch || keys.has('ShiftLeft') || keys.has('ShiftRight') };
  jumpTap = false; return inp;
}
// Mod menu flying: Space or JUMP goes up, Shift or GRAB goes down
function flyStep(b) {
  const i = control(), l = Math.max(1, Math.hypot(i.mx, i.mz)), v = 13 * (me.speed || 1), up = (jumpHeld || keys.has('Space') ? 1 : 0) - (i.grab ? 1 : 0);
  const oldZ = b.z; b.x += i.mx / l * v * STEP; b.z += i.mz / l * v * STEP; b.y = Math.max(HALF, Math.min(35, b.y + up * 10 * STEP));
  b.crossed = crossDoor(b, oldZ);
  if (inHall(b)) { b.x = Math.max(HALL.x - HALL.half + .5, Math.min(HALL.x + HALL.half - .5, b.x)); b.z = Math.max(.5 - HALL.long, Math.min(b.door && Math.abs(b.x - HALL.x) < 1 && b.y < 2.4 ? .5 : -.5, b.z)); b.y = Math.min(HALL.high - .7, b.y); }
  else { const r = Math.hypot(b.x, b.z), lim = ARENA - 0.5; if (r > lim) { b.x *= lim / r; b.z *= lim / r; } }
  b.vx = b.vy = b.vz = 0; b.ground = false; b.cling = null; b.event = null;
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, Math.max(0.001, (now - last) / 1000)); last = now;
  spores.position.y = Math.sin(now / 2500) * 0.8;
  for (const b of bouncers) { b.t = Math.max(0, b.t - dt * 2.5); b.grp.scale.y = 1 - Math.sin(b.t * 12) * b.t * 0.5; }
  if (!playing) {
    const t = now / 1000; demo.update(dt, 0, 9 + HALF + Math.abs(Math.sin(t * 3)) * 0.35, 0, 0.35 + Math.sin(t * .7) * 0.4, false, Math.abs(Math.sin(t * 3)) < 0.15, false);
    const wide = innerWidth > 760; camera.position.set(wide ? 1.4 : 0, 10.1, 4.2); camera.lookAt(wide ? -1.1 : 0, wide ? 9.8 : 9.2, 0);
    renderer.render(scene, camera); return;
  }
  demo.root.visible = demo.blob.visible = false;
  const b = me.body; acc += dt;
  while (acc >= STEP) {
    acc -= STEP; prev.x = b.x; prev.y = b.y; prev.z = b.z; if (me.fly && !me.frozen && !me.jailed) flyStep(b); else step(b, control(), STEP);
    if (b.crossed) { prev.x += SHIFT.x * b.crossed; prev.z += SHIFT.z * b.crossed; const r = me.critter.root.position; r.x += SHIFT.x * b.crossed; r.z += SHIFT.z * b.crossed; b.crossed = 0; }
    if (b.y > 38) { b.y = 38; b.vy = Math.min(0, b.vy); }
    if (b.event) { sfx[b.event]?.(); if (b.event === 'bounce') { let n = null, d = 9; for (const q of bouncers) { const e = Math.hypot(q.c.x - b.x, q.c.z - b.z); if (e < d) { d = e; n = q; } } if (n) n.t = 1; } }
  }
  const f = acc / STEP, x = prev.x + (b.x - prev.x) * f, y = prev.y + (b.y - prev.y) * f, z = prev.z + (b.z - prev.z) * f;
  // Face the wall while climbing, otherwise face where you look
  const face = b.cling && !me.first ? Math.atan2(-b.cling.nx, -b.cling.nz) : me.yaw;
  me.critter.update(dt, x, y, z, face, !!b.cling, b.ground, me.first, me.pitch);

  sendT += dt;
  if (sendT > 0.05 && ws?.readyState === 1) { sendT = 0; ws.send(JSON.stringify({ t: 'm', p: [+b.x.toFixed(2), +b.y.toFixed(2), +b.z.toFixed(2)], r: +(face % (Math.PI * 2)).toFixed(2), f: (b.cling ? 2 : 0) | (b.ground ? 4 : 0) })); }

  // Draw other players slightly in the past so their movement stays smooth
  const at = now - 120; let near = 99;
  for (const o of others.values()) {
    const s = o.snaps; if (!s.length) continue; let i = s.length - 1; while (i > 0 && s[i].at > at) i--;
    const p = s[i], q = s[Math.min(i + 1, s.length - 1)]; let k = q.at > p.at ? Math.max(0, Math.min(1, (at - p.at) / (q.at - p.at))) : 0;
    if (Math.abs(p.x - q.x) > 500) k = 1;
    const ox = p.x + (q.x - p.x) * k, oy = p.y + (q.y - p.y) * k, oz = p.z + (q.z - p.z) * k;
    if (o.critter.root.visible) { o.critter.update(dt, ox, oy, oz, q.r, !!(q.f & 2), !!(q.f & 4), false); if (o.critter.it && !me.it) near = Math.min(near, Math.hypot(ox - x, oy - y, oz - z)); }
  }
  $('danger').style.opacity = sand.on ? Math.max(0, 1 - (me.hp ?? 100) / 70) : snap?.phase === 'play' ? Math.max(0, 1 - near / 11) * 0.8 : 0;

  // Camera
  const cp = Math.cos(me.pitch), dx = Math.sin(me.yaw) * cp, dy = Math.sin(me.pitch), dz = Math.cos(me.yaw) * cp;
  if (me.first) camera.position.set(x, y + 0.45, z);
  else {
    let d; const big = Math.max(1, me.critter.size), cy = y + 0.95 * big;
    d = Math.max(0.5, cameraBack({ x, y: cy, z }, { x: dx, y: dy, z: dz }, 4.8 * big, pig.open, !!b.cling).d - 0.25); camDist = d < camDist ? d : camDist + (d - camDist) * Math.min(1, dt * 6);
    const at = cameraBack({ x, y: cy, z }, { x: dx, y: dy, z: dz }, camDist, pig.open, !!b.cling); camera.position.set(at.x, at.y, at.z); me.critter.root.visible = camDist > 0.9;
  }
  if (me.first) me.critter.root.visible = true;
  camera.lookAt(camera.position.x + dx, camera.position.y + dy, camera.position.z + dz);
  camera.updateMatrixWorld(); sand.frame(dt, now, isTouch); if (sand.on) sand.shakeCam(dt); pig.frame(dt, now); bossView.frame(dt, now);
  pig.render();
}
requestAnimationFrame(frame);
if (location.hostname === 'localhost') window.__sproingo = { me, sand, pig, others, get snap() { return snap; }, renderer };
