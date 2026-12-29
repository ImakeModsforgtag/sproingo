// SANDBOX, server side: NPCs, blaster shots and explosions. The server decides every hit.
import { newBody, spawnPoint, step, findWall, solidAt, ARENA, HALF, inHall } from './public/world.js';
import { WEAPONS, KINDS, BERRY } from './public/arsenal.js';

const MAX_NPCS = 40, MAX_BERRIES = 30;
const valid = (list, i) => Number.isInteger(i) && i >= 0 && i < list.length;
const rnd = (a, b) => a + Math.random() * (b - a);

export class Sandbox {
  constructor(room) {
    this.room = room; this.ents = new Map(); this.shots = []; this.nextId = 1; this.tick = 0;
    for (let i = 0; i < 6; i++) this.spawn(0, ...spawnPoint());
    for (let i = 0; i < 5; i++) this.spawn(BERRY, ...spawnPoint());
  }
  count(berry) { let n = 0; for (const e of this.ents.values()) if ((e.kind === BERRY) === berry) n++; return n; }
  spawn(kind, x, y, z) {
    const berry = kind === BERRY;
    if (this.count(berry) >= (berry ? MAX_BERRIES : MAX_NPCS)) return false;
    const r = Math.hypot(x, z), lim = ARENA - 1.5; if (r > lim) { x *= lim / r; z *= lim / r; }
    const e = { id: this.nextId++, kind, b: newBody(x, Math.max(HALF, Math.min(35, y)), z), hp: KINDS[kind].hp, size: KINDS[kind].size, yaw: rnd(0, 6.28),
      stun: 0, bubble: 0, hurt: 0, fuse: 0, hitWait: 0, wx: x, wz: z, wanderT: 0, sideT: 0, side: 1, owner: 0 };
    this.ents.set(e.id, e); return true;
  }

  message(me, m) {
    const now = Date.now();
    if (m.t === 'w') { if (valid(WEAPONS, m.w) && (!WEAPONS[m.w].special || me.pig)) me.weapon = m.w; return; }
    if (m.t === 'clear') { this.ents.clear(); return; }
    if (m.t === 'spawn') {
      if (inHall(me.b)) return;
      if (!valid(KINDS, m.k) || !Array.isArray(m.p) || !m.p.every(Number.isFinite) || m.p.length !== 3 || now < (me.nextSpawn || 0)) return;
      me.nextSpawn = now + 90; const n = Math.max(1, Math.min(10, Math.trunc(Number(m.n)) || 1));
      for (let i = 0; i < n; i++) {
        const s = n > 1 ? 3.5 : 0, k = m.mix ? [0, 0, 1, 1, 2, 2, 1, 0, 2, 3][i] : m.k;
        if (!this.spawn(k, m.p[0] + rnd(-s, s), m.p[1] + 0.8, m.p[2] + rnd(-s, s))) { me.ws.send('{"t":"full"}'); break; }
      }
      return;
    }
    if (m.t === 'fire') {
      const w = valid(WEAPONS, m.w) && WEAPONS[m.w], d = m.d;
      if (!w || (w.special && !me.pig) || !Array.isArray(d) || d.length !== 3 || !d.every(Number.isFinite) || now < (me.nextFire || 0) || me.frozen || me.jail) return;
      const l = Math.hypot(...d); if (l < 0.01) return;
      me.nextFire = now + w.wait * 1000 * 0.8; me.weapon = m.w;
      const v = d.map(c => c / l), p = [me.b.x, me.b.y + 0.35, me.b.z];
      for (const o of this.room.players.values()) if (o !== me && o.ws?.readyState === 1) o.ws.send(JSON.stringify({ t: 'shot', w: m.w, p, d: v }));
      if (w.cone) this.puff(me, p, v, w); else this.shots.push({ w, wi: m.w, p, v: v.map(c => c * w.speed), life: 2.5, me });
    }
  }

  // The Puff Cannon shoves everything in front of you
  puff(me, p, v, w) {
    const inCone = b => { const dx = b.x - p[0], dy = b.y - p[1], dz = b.z - p[2], d = Math.hypot(dx, dy, dz) || 0.01; return d < w.cone && (d < 1.5 || (dx * v[0] + dy * v[1] + dz * v[2]) / d > 0.75) ? 1 - d / w.cone * 0.5 : 0; };
    for (const e of this.ents.values()) { const k = inCone(e.b); if (k) { this.shove(e, v[0] * 24 * k, 8 * k + v[1] * 10, v[2] * 24 * k); this.damage(e, w.dmg, me); } }
    for (const o of this.room.players.values()) if (o !== me) { const k = inCone(o.b); if (k) this.push(o, v[0] * 16 * k, 7 * k, v[2] * 16 * k); }
  }
  shove(e, x, y, z) { const m = 1 / e.size; e.b.vx += x * m; e.b.vy = Math.min(24, Math.max(e.b.vy, 0) + y * m); e.b.vz += z * m; e.b.ground = false; e.stun = 0.5; }
  push(p, x, y, z) { p.ws?.send(JSON.stringify({ t: 'push', v: [+x.toFixed(1), +y.toFixed(1), +z.toFixed(1)] })); }

  damage(e, n, by) {
    if (!this.ents.has(e.id)) return;
    if (e.kind === BERRY) { if (!e.fuse) { e.fuse = 0.12; e.owner = by; } return; }
    e.hp -= n; e.hurt = 3; if (e.hp > 0) return;
    this.ents.delete(e.id); if (by) by.score++;
    this.room.send({ t: 'pop', k: e.kind, p: this.at(e.b) });
    if (KINDS[e.kind].boom) this.boom(e.b, KINDS[e.kind].boom, 60, by, 0);
  }
  at(b) { return [+b.x.toFixed(1), +b.y.toFixed(1), +b.z.toFixed(1)]; }
  hurtPlayer(p, n) {
    const now = Date.now(); if (p.safe || p.away || now < (p.guard || 0)) return;
    if (p.gear & 1) n *= 0.5;
    p.hp -= n; p.hurtAt = now; if (p.hp > 0) return;
    const [x, y, z] = spawnPoint(); p.hp = 100; p.guard = now + 2500; p.freePass = now + 1500;
    this.room.send({ t: 'ko', id: p.id, p: this.at(p.b) }); Object.assign(p.b, { x, y, z }); p.ws?.send(JSON.stringify({ t: 'tp', p: [x, y, z] }));
  }
  // playerDmg is 0 for blasts players cause, so friends only get launched
  boom(c, r, dmg, by, playerDmg) {
    this.room.send({ t: 'boom', p: this.at(c), r });
    const reach = (b, size = 1) => Math.max(0, 1 - Math.max(0, Math.hypot(b.x - c.x, b.y - c.y, b.z - c.z) - 0.5 * size) / r);
    for (const e of [...this.ents.values()]) {
      const k = reach(e.b, e.size); if (!k) continue;
      const dx = e.b.x - c.x, dz = e.b.z - c.z, l = Math.hypot(dx, dz) || 1;
      this.shove(e, dx / l * 15 * k, 6 + 9 * k, dz / l * 15 * k); this.damage(e, dmg * (0.4 + 0.6 * k), by);
    }
    for (const p of this.room.players.values()) {
      const k = reach(p.b); if (!k) continue;
      const dx = p.b.x - c.x, dz = p.b.z - c.z, l = Math.hypot(dx, dz) || 1;
      this.push(p, dx / l * 13 * k, 7 + 10 * k, dz / l * 13 * k); if (playerDmg) this.hurtPlayer(p, playerDmg * k);
    }
  }

  update(dt) {
    const now = Date.now(), players = [...this.room.players.values()];
    for (const p of players) { if (p.hp < 100 && now - (p.hurtAt || 0) > 4000) p.hp = Math.min(100, p.hp + 12 * dt); }
    for (const e of [...this.ents.values()]) if (this.ents.has(e.id)) this.think(e, players, dt);
    this.shots = this.shots.filter(s => this.fly(s, dt));
    if (this.tick++ % 2 === 0) this.room.send({ t: 'ents', e: [...this.ents.values()].map(e => [e.id, e.kind, +e.b.x.toFixed(2), +e.b.y.toFixed(2), +e.b.z.toFixed(2), +e.yaw.toFixed(1), +(e.hp / KINDS[e.kind].hp).toFixed(2), e.bubble > 0 ? 1 : 0]) });
  }
  fly(s, dt) {
    s.life -= dt; s.v[1] -= s.w.drop * dt; const n = Math.ceil(s.w.speed * dt / 0.3);
    for (let i = 0; i < n; i++) {
      for (let a = 0; a < 3; a++) s.p[a] += s.v[a] * dt / n;
      let hit = null; for (const e of this.ents.values()) if (Math.hypot(e.b.x - s.p[0], e.b.y + (e.size - 1) * HALF - s.p[1], e.b.z - s.p[2]) < 0.85 * e.size) { hit = e; break; }
      if (!hit && !solidAt(...s.p)) continue;
      if (s.w.blast) this.boom({ x: s.p[0], y: s.p[1], z: s.p[2] }, s.w.blast, s.w.dmg, s.me, 0);
      else if (hit) {
        if (s.w.bubble && hit.kind !== BERRY && hit.size < 2) hit.bubble = s.w.bubble;
        else { hit.b.vx += s.v[0] * 0.05; hit.b.vz += s.v[2] * 0.05; this.damage(hit, s.w.dmg, s.me); }
      }
      return false;
    }
    return s.life > 0;
  }
  think(e, players, dt) {
    const b = e.b, K = KINDS[e.kind]; b.gravMul = this.room.grav;
    if (e.kind === BERRY) {
      if (e.fuse > 0 && (e.fuse -= dt) <= 0) { this.ents.delete(e.id); this.boom(b, 6, 80, e.owner, 0); return; }
      if (!b.ground || Math.hypot(b.vx, b.vz) > 0.1) step(b, { mx: 0, mz: 0 }, dt); return;
    }
    e.hurt = Math.max(0, e.hurt - dt); e.hitWait -= dt; e.stun = Math.max(0, e.stun - dt);
    if (e.bubble > 0) {                                  // float up, then drop
      e.bubble -= dt; b.vx *= 0.9; b.vz *= 0.9; b.vy = 2.2; b.gravMul = 0; b.ground = false; step(b, { mx: 0, mz: 0 }, dt); e.yaw += dt * 2; e.fell = e.bubble <= 0; return;
    }
    if (e.fell && b.ground) { e.fell = false; this.damage(e, 25, null); if (!this.ents.has(e.id)) return; }
    let near = null, best = 28; for (const p of players) { if (p.away) continue; const d = Math.hypot(p.b.x - b.x, p.b.y - b.y, p.b.z - b.z); if (d < best) { best = d; near = p; } }
    let mx, mz, speed = K.speed;
    if (K.chase && near) {
      mx = near.b.x - b.x; mz = near.b.z - b.z;
      if (K.boom && best < 2) { this.ents.delete(e.id); this.boom(b, K.boom, 60, null, 45); return; }
      if (!K.boom && best < 1 + 0.6 * e.size && e.hitWait <= 0) { e.hitWait = 1; const l = Math.hypot(mx, mz) || 1; this.push(near, mx / l * 9 * e.size, 6, mz / l * 9 * e.size); this.hurtPlayer(near, K.bonk); }
    } else if (e.hurt > 0 && near) { mx = b.x - near.b.x; mz = b.z - near.b.z; speed = 0.8; }
    else {
      e.wanderT -= dt; if (e.wanderT <= 0) { e.wanderT = rnd(2, 6); const a = rnd(0, 6.28), d = rnd(4, 40); e.wx = Math.cos(a) * d; e.wz = Math.sin(a) * d; }
      mx = e.wx - b.x; mz = e.wz - b.z;
    }
    const l = Math.hypot(mx, mz) || 1; mx /= l; mz /= l; if (l < 0.6) mx = mz = 0;
    if (e.sideT > 0) { e.sideT -= dt; const t = mx; mx = mx * 0.3 - mz * e.side; mz = mz * 0.3 + t * e.side; }
    if (e.stun > 0 || (!b.ground && e.hurt > 2)) mx = mz = 0;
    const wall = b.ground && findWall(b, 0.4), blocked = wall && -(mx * wall.nx + mz * wall.nz) > 0.4; let jump = b.ground && K.chase && Math.random() < dt * 0.3;
    if (blocked) { if (wall.top - b.y < 1.4) jump = true; else if (e.sideT <= 0) { e.sideT = 0.8; e.side = Math.random() < 0.5 ? 1 : -1; } }
    step(b, { mx, mz, jump, speed }, dt / 2); step(b, { mx, mz, speed }, dt / 2);
    if (Math.hypot(mx, mz) > 0.1) e.yaw = Math.atan2(mx, mz);
  }
}
