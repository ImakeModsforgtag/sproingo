// SPROINGO server: hands out the web page, runs the rooms, decides who got tagged.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { createHash, timingSafeEqual } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { checkName, randomName, uniqueName } from './names.js';
import { Boss } from './boss.js';
import { Sandbox } from './sandbox.js';
import { newBody, spawnPoint, step, findWall, inHall, DOOR, HALL, SHIFT, ARENA, HALF } from './public/world.js';

// ---- Settings you can change ----
const PORT = process.env.PORT || 3000;
const ROUND_SECONDS = Number(process.env.ROUND_SECONDS) || 120;
const BREAK_SECONDS = 8;
const FILL_TO = 5;             // bots join until a room has this many
const ROOM_MAX = 10;           // most real players in one room
const TAG_REACH = 1.9;
const MAX_ROOMS = 60;
const TICK = 20;               // updates per second

// The mod menu password. Set ADMIN_KEY on Render or in Command Prompt. NEVER write it in this file,
// because anyone who can see your GitHub could read it. With no password set, the menu stays off.
const ADMIN_KEY = process.env.ADMIN_KEY || '';
const ADMIN_ON = ADMIN_KEY.length >= 8;
const hash = s => createHash('sha256').update(String(s)).digest();
const GIFT = '51fcefecb82f715edb0c052b4d39d96d1c057e88d5c847940170a17f3d256b41';
const giftOk = c => typeof c === 'string' && c.length < 20 && hash(c).toString('hex') === GIFT;
const PIG = 'cc9bd64953b0b3134a3f2331d9913cb64bede964b25046224f981270a3e29f8c';
const isPig = name => hash(name.toLowerCase()).toString('hex') === PIG;
const keyOk = k => ADMIN_ON && timingSafeEqual(hash(k), hash(ADMIN_KEY));

const PUBLIC = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };
const zipped = new Map();      // files are squeezed once, then kept ready to send

const server = http.createServer(async (req, res) => {
  let url;
  try { url = decodeURIComponent(req.url.split('?')[0]); } catch { res.writeHead(400).end(); return; }
  if (url === '/healthz') { res.writeHead(200).end('ok'); return; }
  const file = path.join(PUBLIC, url === '/' ? 'index.html' : url);
  if (!file.startsWith(PUBLIC + path.sep)) { res.writeHead(403).end(); return; }
  try {
    if (!zipped.has(file)) { const data = await readFile(file); zipped.set(file, { data, gz: gzipSync(data), tag: '"' + hash(data.toString('latin1')).toString('hex').slice(0, 20) + '"' }); }
    const f = zipped.get(file), head = { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache', ETag: f.tag, Vary: 'Accept-Encoding' };
    if (req.headers['if-none-match'] === f.tag) { res.writeHead(304, head).end(); return; }
    const gz = /\bgzip\b/.test(req.headers['accept-encoding'] || ''); if (gz) head['Content-Encoding'] = 'gzip';
    res.writeHead(200, head); res.end(gz ? f.gz : f.data);
  } catch { res.writeHead(404).end('Not found'); }
});

const rand = n => Math.floor(Math.random() * n);
const rooms = new Map();
let nextId = 1;

class Room {
  constructor(code, isPrivate, box) {
    this.code = code; this.isPrivate = isPrivate;
    this.players = new Map();
    this.fill = box ? 0 : FILL_TO; this.grav = 1;
    this.mode = 'spread'; this.phase = 'break'; this.left = 0; this.tick = 0;
    if (box) { this.mode = this.phase = 'box'; this.box = new Sandbox(this); } else this.startRound();
  }
  names() { return [...this.players.values()].map(p => p.name); }
  humans() { return [...this.players.values()].filter(p => !p.bot); }
  send(msg) { const m = JSON.stringify(msg); for (const p of this.players.values()) if (p.ws?.readyState === 1) p.ws.send(m); }

  add(p) {
    this.players.set(p.id, p); this.boss?.greet(p);
    this.balanceBots();
    this.sendRoster();
  }
  remove(p) {
    this.players.delete(p.id);
    if (!this.humans().length) { rooms.delete(this.code); return; }
    this.balanceBots(); this.ensureIt(); this.sendRoster();
  }
  balanceBots() {
    const bots = [...this.players.values()].filter(p => p.bot);
    let extra = this.players.size - this.fill;
    for (const b of bots) { if (extra-- <= 0) break; this.players.delete(b.id); }
    while (this.players.size < this.fill) {
      const b = makePlayer(null, uniqueName(randomName(), this.names()), rand(8), true);
      this.players.set(b.id, b);
    }
    this.ensureIt();
  }
  sendRoster() {
    this.send({ t: 'roster', ps: [...this.players.values()].map(p => [p.id, p.name, p.color, p.bot ? 1 : 0, p.plush ? 1 : 0, p.gear]) });
  }
  // Somebody present must always be It
  ensureIt() {
    if (this.phase !== 'play') return;
    const all = [...this.players.values()], now = Date.now();
    if (all.some(p => p.it && !p.away)) return;
    if (this.mode === 'classic') all.forEach(p => p.it = false);
    const free = all.filter(p => !p.away);
    if (free.length) this.makeIt(free[rand(free.length)], null, now);
  }
  // Everything the mod menu can do. Only called for a connection that gave the right password.
  admin(me, m) {
    if (this.box && (m.do === 'mode' || m.do === 'bots')) return;
    const p = this.players.get(m.id) || me, now = Date.now(), v = Number(m.v) || 0;
    const move = (who, to) => {
      const y = to.b.y + 0.3, a = Math.random() * 6.28;
      let x = to.b.x + Math.cos(a) * 2.5, z = to.b.z + Math.sin(a) * 2.5; const r = Math.hypot(x, z);
      if (inHall(to.b)) { x = Math.max(HALL.x - 10, Math.min(HALL.x + 10, x)); z = Math.max(1 - HALL.long, Math.min(-1, z)); }
      else if (r > ARENA - 1) { x *= (ARENA - 1) / r; z *= (ARENA - 1) / r; }
      Object.assign(who.b, { x, y, z, vx: 0, vy: 0, vz: 0 }); who.freePass = now + 1500; if (inHall(to.b)) { who.vip = true; who.ws?.send('{"t":"scan","ok":true}'); } who.freezeTag = Math.max(who.freezeTag, now + 1500);
      if (who.ws) who.ws.send(JSON.stringify({ t: 'tp', p: [x, y, z] }));
    };
    switch (m.do) {
      case 'safe': me.safe = !!v; break;
      case 'size': p.size = Math.max(0.4, Math.min(3, v || 1)); break;
      case 'it': if (this.phase === 'play' && !p.it) { if (this.mode === 'classic') for (const o of this.players.values()) o.it = false; this.makeIt(p, null, now); } break;
      case 'notit': if (this.phase === 'play' && p.it) {
        p.it = false; const rest = [...this.players.values()].filter(o => o !== p && !o.away);
        if (rest.length && !rest.some(o => o.it)) this.makeIt(rest[rand(rest.length)], null, now);
      } break;
      case 'rename': p.name = uniqueName(randomName(), this.names()); p.pig = p.vip = false; p.gear = 0; p.ws?.send(JSON.stringify({ t: 'named', name: p.name })); this.sendRoster(); break;
      case 'goto': if (p !== me) move(me, p); break;
      case 'bring': if (p !== me) move(p, me); break;
      case 'freeze': if (p !== me) { p.frozen = !p.frozen; p.ws?.send(JSON.stringify({ t: 'fz', on: p.frozen })); } break;
      case 'kick': if (p !== me) { if (p.ws) p.ws.close(4001, 'kicked'); else { this.players.delete(p.id); this.fill = Math.max(2, this.fill - 1); this.ensureIt(); this.sendRoster(); } } break;
      case 'mode': this.mode = m.v === 'classic' ? 'spread' : 'classic'; this.startRound(); break;
      case 'time': if (this.phase === 'play') this.left = Math.max(5, Math.min(900, this.left + v)); break;
      case 'end': if (this.phase === 'play') this.endRound(); break;
      case 'grav': this.grav = Math.max(0.2, Math.min(2, v || 1)); this.send({ t: 'world', grav: this.grav }); break;
      case 'bots': this.fill = Math.max(2, Math.min(12, Math.round(v))); this.balanceBots(); this.sendRoster(); break;
    }
  }
  // The eye at the secret door
  scan(p) {
    const now = Date.now(); if (now - p.scanAt < 2000 || Math.hypot(p.b.x - DOOR.x, p.b.z - DOOR.z) > 7) return;
    p.scanAt = now; p.vip = p.pig; p.ws.send(JSON.stringify({ t: 'scan', ok: p.vip })); if (p.vip) return;
    p.ws.send('{"t":"push","v":[0,9,13]}');
    if (this.phase === 'play' && !p.it) { if (this.mode === 'classic') for (const o of this.players.values()) o.it = false; this.makeIt(p, null, now); }
  }
  // Piggy Police: 3 seconds of chasing, then up to 10 in the time-out chair. Tapping jump gets you out sooner.
  arrest(p, id) {
    const now = Date.now(), who = this.players.get(id), say = text => p.ws.send(JSON.stringify({ t: 'say', text }));
    if (!who || who === p) return;
    if (now < p.policeAt) return say(`The Piggy Police need ${Math.ceil((p.policeAt - now) / 1000)} more seconds to rest.`);
    if (who.away || who.jail || who.chase) return say('They cannot be arrested right now.');
    if (now < who.pardon) return say(`${who.name} was just arrested. Pick someone else for now.`);
    p.policeAt = now + 15000; who.chase = now + 3000; who.pardon = now + (who.name === 'ColtieBoltie1' ? 16000 : 60000); this.send({ t: 'arrest', id: who.id, by: p.id });
  }
  free(p, early) { p.jail = 0; this.send({ t: 'free', id: p.id, early }); }
  police(now) {
    for (const p of this.players.values()) {
      if (p.chase && now > p.chase) { p.chase = 0; if (!p.away) { p.jail = now + 10000; p.wiggles = 0; p.jailX = p.b.x; p.jailZ = p.b.z; this.send({ t: 'jail', id: p.id }); } }
      else if (p.jail && now > p.jail) this.free(p, false);
    }
  }
  // Anyone can call the boss in Sandbox. In tag it takes the piggy menu or the owner's mod menu.
  callBoss(p) {
    const now = Date.now(), say = text => p.ws.send(JSON.stringify({ t: 'say', text }));
    if (!this.box && !p.vip && !p.admin) return;
    if (this.boss) return say('Grumblewheek is already here!');
    if (now < (this.bossAt || 0)) return say(`Grumblewheek needs ${Math.ceil((this.bossAt - now) / 1000)} more seconds.`);
    this.boss = new Boss(this);
  }
  piggy(p, what, id) {
    const now = Date.now(); if (!p.vip) return;
    if (what === 'arrest') { this.arrest(p, id); return; }
    if (what === 'tiny' || what === 'normal') { p.size = what === 'tiny' ? 0.55 : 1; return; }
    if (!['stampede', 'rain', 'buddies', 'wheek'].includes(what) || now - p.pigAt < 3000) return;
    p.pigAt = now; this.send({ t: 'pigfx', do: what });
  }
  makeIt(p, by, now) {
    p.it = true; p.freezeTag = now + 1500; p.lastBy = by ? by.id : 0;
    this.send({ t: 'tag', who: p.id, by: by ? by.id : 0 });
  }
  startRound() {
    this.mode = this.mode === 'classic' ? 'spread' : 'classic';
    this.phase = 'play'; this.left = ROUND_SECONDS;
    for (const p of this.players.values()) { p.it = false; p.score = 0; p.tags = 0; p.shield = 1; }
    this.send({ t: 'round', mode: this.mode });
    this.ensureIt();
  }
  endRound() {
    this.phase = 'break'; this.left = BREAK_SECONDS;
    const rank = [...this.players.values()].sort((a, b) => b.score - a.score);
    this.send({ t: 'end', mode: this.mode, rank: rank.map(p => [p.id, Math.round(p.score)]) });
  }
  update(dt) {
    const now = Date.now(), all = [...this.players.values()];
    this.left -= dt;
    // Phone locked, tab hidden, or inside the secret hall: out of play
    for (const p of all) { p.idle = !p.bot && now - p.lastMove > 5000; const away = p.idle || inHall(p.b) || p.jail > 0; if (away !== p.away) { p.away = away; this.ensureIt(); } }
    this.police(now);
    if (this.boss) { this.boss.update(dt); if (this.boss.done) { this.boss = null; this.bossAt = now + 10000; } }
    if (this.box) this.box.update(dt);
    else if (this.phase === 'break') { if (this.left <= 0) this.startRound(); }
    else {
      for (const p of all) {
        if (!p.it && !p.away) p.score += dt;              // 1 point per second untagged
      }
      this.checkTags(all, now);
      const present = all.filter(p => !p.away);
      if (this.left <= 0 || (this.mode === 'spread' && present.every(p => p.it))) this.endRound();
    }
    for (const p of all) if (p.bot) botThink(p, this, dt);
    this.send({
      t: 'snap', left: Math.max(0, Math.ceil(this.left)), phase: this.phase, mode: this.mode,
      ps: all.map(p => [p.id, +p.b.x.toFixed(2), +p.b.y.toFixed(2), +p.b.z.toFixed(2), +p.yaw.toFixed(2),
        (p.it ? 1 : 0) | (p.climb ? 2 : 0) | (p.ground ? 4 : 0) | (p.idle ? 8 : 0) | (p.jail ? 16 : 0), Math.round(p.score), p.size, Math.ceil(p.hp), p.weapon])
    });
  }
  checkTags(all, now) {
    for (const a of all) {
      if (!a.it || a.away || now < a.freezeTag) continue;
      for (const b of all) {
        if (b.it || b.away || b.safe || (this.mode === 'classic' && a.lastBy === b.id && now < a.freezeTag + 1500)) continue;
        if (Math.hypot(a.b.x - b.b.x, a.b.y - b.b.y, a.b.z - b.b.z) > TAG_REACH) continue;
        if (b.gear & 1 && b.shield) { b.shield = 0; a.freezeTag = now + 1500; b.ws?.send('{"t":"blocked","me":1}'); a.ws?.send('{"t":"blocked"}'); return; }
        a.score += 10; a.tags++;
        if (this.mode === 'classic') a.it = false;
        this.makeIt(b, a, now);
        if (this.mode === 'classic') return;
      }
    }
  }
}

function makePlayer(ws, name, color, bot) {
  const [x, y, z] = spawnPoint();
  return { id: nextId++, ws, name, color, bot, b: newBody(x, y, z), yaw: 0, it: false, score: 0, tags: 0,
    freezeTag: 0, lastBy: 0, gear: 0, shield: 1, pig: false, vip: false, scanAt: 0, pigAt: 0, policeAt: 0, chase: 0, jail: 0, pardon: 0, wiggles: 0, wiggleAt: 0, idle: false, size: 1, hp: 100, weapon: 0, safe: false, frozen: false, admin: false, freePass: 0, away: false, climb: false, ground: true, lastMove: Date.now(), budget: 40, budgetAt: Date.now(),
    ai: { wx: 0, wz: 0, wanderT: 0, stuck: 0, side: 1, sideT: 0, skill: 0.78 + Math.random() * 0.14 } };
}

// ---- Bots use the same movement code as players ----
function botThink(p, room, dt) {
  const s = p.b, ai = p.ai;
  if (p.frozen) return;
  if (p.jail) { step(s, { mx: 0, mz: 0 }, dt); p.climb = false; p.ground = s.ground; if (Math.random() < dt * 1.5 && ++p.wiggles >= 9) room.free(p, true); return; }
  s.gravMul = room.grav;
  let mx = 0, mz = 0, jump = false, grab = false, near = null, best = 1e9;
  for (const o of room.players.values()) {
    if (o === p || o.away || o.it === p.it) continue;
    const d = Math.hypot(o.b.x - s.x, (o.b.y - s.y) * 1.5, o.b.z - s.z);
    if (d < best) { best = d; near = o; }
  }
  const chasing = p.it && near && room.phase === 'play';
  if (chasing) { mx = near.b.x - s.x; mz = near.b.z - s.z; }
  else if (!p.it && near && best < 13 && room.phase === 'play') {
    mx = s.x - near.b.x; mz = s.z - near.b.z;
    const r = Math.hypot(s.x, s.z);
    if (r > ARENA - 9) { const k = (r - ARENA + 9) / 5; mx = mx / best - s.x / r * k; mz = mz / best - s.z / r * k; }
  } else {
    ai.wanderT -= dt;
    if (ai.wanderT <= 0) { ai.wanderT = 2 + Math.random() * 3; const a = Math.random() * 6.28, d = Math.random() * 34; ai.wx = Math.cos(a) * d; ai.wz = Math.sin(a) * d; }
    mx = ai.wx - s.x; mz = ai.wz - s.z;
  }
  const len = Math.hypot(mx, mz) || 1;
  if (len > 1 || !chasing) { mx /= len; mz /= len; }
  if (ai.sideT > 0) { ai.sideT -= dt; const t = mx; mx = mx * 0.3 - mz * ai.side; mz = mz * 0.3 + t * ai.side; }

  const above = chasing && near.b.y > s.y + 1.2;
  const wall = findWall(s, 0.5);
  const blocked = wall && -(mx * wall.nx + mz * wall.nz) > 0.4;
  if (blocked && (above || (!p.it && best < 9)) && wall.top !== 99) grab = true;
  else if (blocked && s.ground) { if (wall.top - s.y < 1.4) jump = true; else if (ai.sideT <= 0) { ai.sideT = 0.6; ai.side = Math.random() < 0.5 ? 1 : -1; } }
  if (s.ground && Math.random() < dt * (chasing ? 0.5 : 0.35)) jump = true;

  const ox = s.x, oy = s.y, oz = s.z;
  const skill = s.cling ? 1 : ai.skill;
  step(s, { mx, mz, jump, grab, speed: skill }, dt / 2);
  step(s, { mx, mz, jump: false, grab, speed: skill }, dt / 2);
  ai.stuck = Math.hypot(s.x - ox, s.y - oy, s.z - oz) < 0.03 && !(chasing && len < 1) ? ai.stuck + dt : 0;
  if (ai.stuck > 0.5) { ai.stuck = 0; ai.sideT = 0.8; ai.side *= -1; ai.wanderT = 0; }
  if (Math.hypot(mx, mz) > 0.1) p.yaw = Math.atan2(mx, mz);
  p.climb = !!s.cling; p.ground = s.ground;
}

// ---- Connections ----
const wss = new WebSocketServer({ server, maxPayload: 1024 });
const CODE = 'ABCDEFGHJKMNPQRSTUVWXYZ';
function newCode() { let c; do { c = Array.from({ length: 4 }, () => CODE[rand(CODE.length)]).join(''); } while (rooms.has(c)); return c; }

function findRoom(want, box) {
  const code = String(want || '').toUpperCase();
  if (code === 'NEW') return rooms.size < MAX_ROOMS ? openRoom(newCode(), true, box) : 'The server is full. Try again soon.';
  if (code) {
    const r = rooms.get(code) || (giftOk(code) && rooms.size < MAX_ROOMS ? openRoom(code, true, box) : null);
    if (!r) return `Room ${code.replace(/[^A-Z0-9]/g, '').slice(0, 6)} was not found. Check the code, or make a new room.`;
    return r.humans().length < ROOM_MAX ? r : 'That room is full.';
  }
  for (const r of rooms.values()) if (!r.isPrivate && !!r.box === box && r.humans().length < ROOM_MAX) return r;
  return rooms.size < MAX_ROOMS ? openRoom(newCode(), false, box) : 'The server is full. Try again soon.';
}
function openRoom(code, priv, box) { const r = new Room(code, priv, box); rooms.set(code, r); return r; }

wss.on('connection', ws => {
  let me = null, room = null, count = 0, windowAt = Date.now(), wrong = 0;
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('error', () => {});
  ws.on('message', raw => {
    const now = Date.now();
    if (now - windowAt > 1000) { windowAt = now; count = 0; }
    if (++count > 90) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;

    if (m.t === 'join' && !me) {
      const r = findRoom(m.room, !!m.box);
      if (typeof r === 'string') { ws.send(JSON.stringify({ t: 'no', why: r })); return; }
      room = r;
      const checked = checkName(m.name), name = uniqueName(checked.name, r.names());
      me = makePlayer(ws, name, Math.abs(Math.trunc(Number(m.color) || 0)) % 8, false);
      me.pig = isPig(name); const gift = giftOk(r.code); me.plush = m.plush !== 0 && (gift || giftOk(m.gift));
      ws.send(JSON.stringify({ t: 'hi', gift, pig: me.pig, id: me.id, name, why: checked.why, room: r.code, isPrivate: r.isPrivate, pos: [me.b.x, me.b.y, me.b.z], box: !!r.box, mode: r.mode, grav: r.grav }));
      r.add(me);
    } else if (m.t === 'admin' && me) {
      if (wrong >= 5) return;
      me.admin = typeof m.key === 'string' && m.key.length <= 200 && keyOk(m.key);
      if (!me.admin) wrong++;
      ws.send(JSON.stringify({ t: 'admin', ok: me.admin }));
      if (wrong >= 5) ws.close(4002, 'too many tries');
    } else if (m.t === 'do' && me) {
      if (me.admin) room.admin(me, m);
    } else if (me && m.t === 'boss') room.callBoss(me);
    else if (me && m.t === 'feed') room.boss?.feed(me);
    else if (me && m.t === 'scan') room.scan(me);
    else if (me && m.t === 'pig') room.piggy(me, m.do, m.id);
    else if (me && m.t === 'wiggle') { if (me.jail && now - me.wiggleAt > 90) { me.wiggleAt = now; if (++me.wiggles >= 15) room.free(me, true); } }
    else if (me && m.t === 'gear') { if (me.pig && [0, 1, 2, 3].includes(m.g) && m.g !== me.gear) { me.gear = m.g; room.sendRoster(); }
    } else if (me && room.box && ['fire', 'spawn', 'clear', 'w'].includes(m.t)) {
      room.box.message(me, m);
    } else if (m.t === 'm' && me) {
      const p = m.p;
      if (!Array.isArray(p) || p.length !== 3 || !p.every(Number.isFinite) || !Number.isFinite(m.r)) return;
      // Movement allowance: stops teleport cheats but forgives laggy phones
      me.budget = Math.min(60, me.budget + (now - me.budgetAt) / 1000 * 40); me.budgetAt = now;
      const inside = p[0] > 500, k = inside === inHall(me.b) ? 0 : inside ? 1 : -1;      // going through the secret door is not a teleport
      const d = Math.hypot(p[0] - me.b.x - SHIFT.x * k, p[1] - me.b.y, p[2] - me.b.z - SHIFT.z * k);
      const place = inside ? me.vip && Math.abs(p[0] - HALL.x) < HALL.half && p[2] < 0.6 && p[2] > -HALL.long && p[1] < HALL.high : Math.hypot(p[0], p[2]) < ARENA + 0.5;
      const ok = (me.admin || now < me.freePass || d <= me.budget) && place && (!me.jail || now < me.freePass || Math.hypot(p[0] - me.jailX, p[2] - me.jailZ) < 4) && p[1] > HALF - 0.3 && p[1] < 40;
      me.lastMove = now;
      if (!ok) { ws.send(JSON.stringify({ t: 'tp', p: [me.b.x, me.b.y, me.b.z] })); return; }
      me.budget = Math.max(0, me.budget - d);
      [me.b.x, me.b.y, me.b.z] = p;
      me.yaw = m.r % (Math.PI * 2); me.climb = !!(m.f & 2); me.ground = !!(m.f & 4);
    }
  });
  ws.on('close', () => { if (me) room.remove(me); me = null; });
});

setInterval(() => { for (const r of rooms.values()) r.update(1 / TICK); }, 1000 / TICK);
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 15000);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`SPROINGO is running. Open http://localhost:${PORT}`);
  console.log(ADMIN_ON ? 'Mod menu: on' : 'Mod menu: off (set ADMIN_KEY to 8 or more characters to turn it on)');
});
