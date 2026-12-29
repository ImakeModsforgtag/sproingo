// GRUMBLEWHEEK, the hangry giant. He can't be hurt, only fed. The server runs him for the whole room.
import { cyls, caps, boxes, solidAt, inHall, ARENA, HALF } from './public/world.js';

// ---- Change these to make him easier or harder ----
const BASE = 10, PER_PLAYER = 6, MAX_GOAL = 46;   // how much food he needs
const SECONDS = 180;                              // how long you have
const CARRY = 3, FOOD_MAX = 12;                   // what you can hold, and how much food is out at once
const WORTH = [1, 2];                             // carrot, hay
export const FEED_RANGE = 11;
const BODY = 1.9;                                 // how wide he is, for bumping into things

const rnd = (a, b) => a + Math.random() * (b - a);

export class Boss {
  constructor(room) {
    const people = room.humans().length;
    Object.assign(this, { room, x: 0, z: 27, yaw: Math.PI, full: 0, goal: Math.min(MAX_GOAL, BASE + PER_PLAYER * people), left: SECONDS, food: [], nextId: 1, foodT: 0, stompT: 5, sideT: 0, side: 1, stuck: 0, tick: 0, done: false, fed: new Map(), wake: 2.5 });
    for (const p of room.players.values()) p.carry = [];
    this.slide(); for (let i = 0; i < 7; i++) this.drop(false);
    room.send({ t: 'bossin', goal: this.goal }); this.sendFood(); room.send(this.state());
  }
  state() { return { t: 'boss', x: +this.x.toFixed(2), z: +this.z.toFixed(2), r: +this.yaw.toFixed(2), full: this.full, goal: this.goal, left: Math.ceil(this.left) }; }
  sendFood(ws) { const m = { t: 'food', f: this.food.map(f => [f.id, f.k, +f.x.toFixed(1), +f.y.toFixed(1), +f.z.toFixed(1)]) }; ws ? ws.send(JSON.stringify(m)) : this.room.send(m); }
  greet(p) { p.carry = []; if (p.ws) { p.ws.send(JSON.stringify(this.state())); this.sendFood(p.ws); } }
  sendCarry(p) { p.ws?.send(JSON.stringify({ t: 'carry', c: p.carry })); }

  // Mostly on the ground, sometimes up on a mushroom
  drop(tell = true) {
    if (this.food.length >= FOOD_MAX) return;
    for (let i = 0; i < 30; i++) {
      let x, y, z;
      if (Math.random() < 0.25) { const flat = caps.filter(c => !c.bouncy), c = flat[Math.floor(Math.random() * flat.length)]; x = c.x + rnd(-1.5, 1.5); z = c.z + rnd(-1.5, 1.5); y = c.y + 0.5; }
      else { const a = rnd(0, 6.28), d = rnd(6, ARENA - 5); x = Math.cos(a) * d; z = Math.sin(a) * d; y = 0.5; if (solidAt(x, 0.6, z) || solidAt(x + .6, 0.6, z) || solidAt(x - .6, 0.6, z)) continue; }
      if (Math.hypot(x - this.x, z - this.z) < 6 || this.food.some(f => Math.hypot(f.x - x, f.z - z) < 3)) continue;
      this.food.push({ id: this.nextId++, k: Math.random() < 0.35 ? 1 : 0, x, y, z }); if (tell) this.sendFood(); return;
    }
  }
  playing() { return [...this.room.players.values()].filter(p => !p.bot && !p.idle && !p.jail && !inHall(p.b)); }

  feed(p) {
    const now = Date.now();
    if (this.done || p.jail || p.idle || inHall(p.b) || !p.carry?.length || now < (p.feedAt || 0) || Math.hypot(p.b.x - this.x, p.b.y - 1.5, p.b.z - this.z) > FEED_RANGE + 1) return;
    p.feedAt = now + 220; const k = p.carry.pop(); this.full = Math.min(this.goal, this.full + WORTH[k]); this.fed.set(p.id, (this.fed.get(p.id) || 0) + WORTH[k]);
    this.sendCarry(p); this.room.send({ t: 'fed', id: p.id, k }); if (this.full >= this.goal) this.finish(true);
  }
  finish(won) {
    this.done = true; const top = [...this.fed].filter(([id]) => this.room.players.has(id)).sort((a, b) => b[1] - a[1])[0];
    if (won) for (const id of this.fed.keys()) { const p = this.room.players.get(id); if (p) p.score += 15; }
    for (const p of this.room.players.values()) { p.carry = []; this.sendCarry(p); }
    this.food = []; this.sendFood(); this.room.send({ t: 'bossout', won, top: top ? top[0] : 0, helped: [...this.fed.keys()] });
  }
  push(p, power, up) { const dx = p.b.x - this.x, dz = p.b.z - this.z, l = Math.hypot(dx, dz) || 1; p.ws?.send(JSON.stringify({ t: 'push', v: [+(dx / l * power).toFixed(1), up, +(dz / l * power).toFixed(1)] })); }
  // A bonk knocks one snack out of your hands
  bonk(p, power, up) { if (p.safe) return; this.push(p, power, up); if (p.carry?.length) { p.carry.pop(); this.sendCarry(p); } if (this.room.box) this.room.box.hurtPlayer(p, 12); }

  slide() {
    for (const c of cyls) { const dx = this.x - c.x, dz = this.z - c.z, l = Math.hypot(dx, dz) || 0.01, m = c.r + BODY; if (l < m) { this.x = c.x + dx / l * m; this.z = c.z + dz / l * m; } }
    for (const b of boxes) { if (b.y0 > 3) continue; const px = Math.max(b.x0, Math.min(b.x1, this.x)), pz = Math.max(b.z0, Math.min(b.z1, this.z)), dx = this.x - px, dz = this.z - pz, l = Math.hypot(dx, dz); if (l < 0.01) { this.z = b.z1 + BODY; continue; } if (l < BODY) { this.x = px + dx / l * BODY; this.z = pz + dz / l * BODY; } }
    const r = Math.hypot(this.x, this.z), lim = ARENA - BODY - 0.5; if (r > lim) { this.x *= lim / r; this.z *= lim / r; }
  }
  update(dt) {
    if (this.done) return; this.left -= dt; if (this.left <= 0) { this.finish(false); return; }
    const all = this.playing(), hangry = this.full >= this.goal / 2;
    this.foodT -= dt; if (this.foodT <= 0) { this.foodT = Math.max(0.8, 2.2 - all.length * 0.3); this.drop(); }
    for (const p of all) {
      p.carry ??= []; if (p.carry.length >= CARRY) continue;
      const i = this.food.findIndex(f => Math.hypot(f.x - p.b.x, f.y - p.b.y, f.z - p.b.z) < 1.7); if (i >= 0) { p.carry.push(this.food[i].k); this.food.splice(i, 1); this.sendCarry(p); this.sendFood(); }
    }
    this.wake -= dt;
    if (this.wake <= 0 && all.length) {
      const near = all.reduce((a, b) => Math.hypot(a.b.x - this.x, a.b.z - this.z) < Math.hypot(b.b.x - this.x, b.b.z - this.z) ? a : b), dist = Math.hypot(near.b.x - this.x, near.b.z - this.z);
      let mx = (near.b.x - this.x) / (dist || 1), mz = (near.b.z - this.z) / (dist || 1); const v = hangry ? 5 : 3.6;
      if (this.sideT > 0) { this.sideT -= dt; const t = mx; mx = mx * 0.2 - mz * this.side; mz = mz * 0.2 + t * this.side; }
      if (dist > 2.6) { const ox = this.x, oz = this.z; this.x += mx * v * dt; this.z += mz * v * dt; this.slide(); this.stuck = Math.hypot(this.x - ox, this.z - oz) < v * dt * 0.35 ? this.stuck + dt : 0; if (this.stuck > 0.4) { this.stuck = 0; this.sideT = 1.1; this.side *= -1; } }
      this.yaw = Math.atan2(mx, mz);
      const now = Date.now(); for (const p of all) if (now > (p.bonkAt || 0) && p.b.y < 4 && Math.hypot(p.b.x - this.x, p.b.z - this.z) < 2.7) { p.bonkAt = now + 1500; this.bonk(p, 13, 9); }
      this.stompT -= dt;
      if (this.stompT <= 0 && dist < 12) { this.stompT = hangry ? 4 : 6; this.stompAt = 0.8; this.room.send({ t: 'windup' }); }
    }
    // The stomp lands a moment after the warning. Jump over it, or stand on something.
    if (this.stompAt > 0 && (this.stompAt -= dt) <= 0) { this.room.send({ t: 'stomp' }); for (const p of all) if (p.b.y - HALF < 0.4 && Math.hypot(p.b.x - this.x, p.b.z - this.z) < 9) this.bonk(p, 11, 10); }
    if (this.tick++ % 2 === 0) this.room.send(this.state());
  }
}
