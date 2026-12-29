// The map and the movement rules.
// The server (for bots) and every browser (for players) run this same file.

export const ARENA = 46;        // how far from the middle you can go
export const RIM_TOP = 7;       // how high the outer rock wall is climbable
export const HALF = 0.6;        // half of a player's height
export const RAD = 0.45;        // a player's radius

// Tweak these to change how the game feels.
export const TUNE = {
  gravity: 24, jump: 9.5, run: 8, chainBonus: 1, chainMax: 4,
  bounce: 17, climb: 5.5, wallKick: 8
};

export const cyls = [];         // {x,z,r,y0,y1,kind}
export const caps = [];         // {x,z,r,y,bouncy}  land on top, pass up through
export const boxes = [];        // {x0,x1,y0,y1,z0,z1,kind}

const cyl = (x, z, r, y0, y1, kind) => cyls.push({ x, z, r, y0, y1, kind });
const box = (x, z, w, d, y0, y1, kind) =>
  boxes.push({ x0: x - w / 2, x1: x + w / 2, y0, y1, z0: z - d / 2, z1: z + d / 2, kind });
function mushroom(x, z, height, capR, bouncy = false) {
  cyl(x, z, Math.max(0.5, capR * 0.26), 0, height, 'stem');
  caps.push({ x, z, r: capR, y: height, bouncy });
}

function buildMap() {
  // Giant mushroom in the middle, with a ring of smaller ones
  mushroom(0, 0, 9, 6.5);
  const ring = [5, 7, 4, 6.5, 5.5, 7.5];
  ring.forEach((h, i) => {
    const a = i / 6 * Math.PI * 2 + Math.PI / 6;
    mushroom(Math.cos(a) * 17, Math.sin(a) * 17, h, 3.6);
  });
  // Bouncy ones
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2 + Math.PI / 4;
    mushroom(Math.cos(a) * 10, Math.sin(a) * 10, 1.1, 1.9, true);
    mushroom(Math.cos(a + 0.35) * 27, Math.sin(a + 0.35) * 27, 1.1, 1.9, true);
  }
  // Plank bridges from the middle mushroom out to two rock towers
  for (const s of [1, -1]) {
    box(s * 15.5, 0, 20, 1.8, 8.5, 8.9, 'plank');
    cyl(s * 26.5, 0, 2.4, 0, 8.84, 'rock');
  }
  // Crystals to climb and dodge around
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2 + 0.2;
    const d = i % 2 ? 37 : 32;
    cyl(Math.cos(a) * d, Math.sin(a) * d, 1.1 + (i % 3) * 0.25, 0, 4 + (i * 7 % 5), 'crystal');
  }
  // A hollow log tunnel and a stepped block fort
  box(-1.9, 28, 0.7, 11, 0, 3, 'log');
  box(1.9, 28, 0.7, 11, 0, 3, 'log');
  box(0, 28, 4.5, 11, 3, 3.6, 'log');
  box(0, -29, 9, 6, 0, 1.6, 'block');
  box(-2, -29.5, 5, 5, 1.6, 3.4, 'block');
  box(-3.2, -30, 2.6, 4, 3.4, 5.4, 'block');
  // Low walls for quick hops
  [[20, 27], [-22, 25], [-21, -26], [22, -25]].forEach(([x, z], i) =>
    i % 2 ? box(x, z, 7, 1, 0, 1.7, 'block') : box(x, z, 1, 7, 0, 1.7, 'block'));
}
buildMap();

// The secret hall sits far away from the garden. The two sides of its door are SHIFT apart,
// so stepping through the arch moves you there without any loading or turning.
export const DOOR = { x: -13, z: -37, half: 1.25, high: 3 };
export const HALL = { x: 1000, half: 11, long: 26, high: 9, shop: [1000, -22.5], computer: [990, -8] };
export const SHIFT = { x: HALL.x - DOOR.x, z: -DOOR.z };
export const inHall = p => p.x > 500;
export const roomBoxes = [];
for (const s of [-1, 1]) box(DOOR.x + s * (DOOR.half + 0.175), DOOR.z - 0.1, 0.35, 0.5, 0, DOOR.high + 0.5, 'arch');
box(DOOR.x, DOOR.z - 0.1, DOOR.half * 2, 0.5, DOOR.high + 0.15, DOOR.high + 0.5, 'arch');
box(DOOR.x, DOOR.z - 0.28, DOOR.half * 2, 0.12, 0, DOOR.high + 0.15, 'door');
{
  const add = (x, z, w, d, y0, y1, kind) => roomBoxes.push({ x0: HALL.x + x - w / 2, x1: HALL.x + x + w / 2, y0, y1, z0: z - d / 2, z1: z + d / 2, kind });
  add(0, -22.5, 9, 1, 0, 1.4, 'shop'); add(-10, -8, 0.9, 2.2, 0, 1.3, 'metal');
  add(-8.5, -14, 3.5, 3, 0, 1.6, 'hay'); add(-9, -17, 2.6, 2.6, 0, 3, 'hay'); add(-9.4, -14, 1.8, 2, 1.6, 3, 'hay'); add(8.8, -3.4, 2.8, 2.6, 0, 1.6, 'hay');
}
const inDoorway = (s, x) => Math.abs(s.x - x) < DOOR.half && s.y - HALF < DOOR.high - 0.6;
function hallWalls(s) {
  const f = s.y + HALF - HALL.high; if (f > 0) { s.y -= f; s.vy = Math.min(0, s.vy); }
  const r = s.x - HALL.x, w = HALL.half - RAD; if (r > w) pushOut(s, -1, 0, r - w); if (r < -w) pushOut(s, 1, 0, -w - r);
  if (s.z < RAD - HALL.long) pushOut(s, 0, 1, RAD - HALL.long - s.z);
  if (s.z > -RAD && !(s.door && Math.abs(r) < DOOR.half - RAD + 0.1 && s.y - HALF < DOOR.high - 0.6)) pushOut(s, 0, -1, s.z + RAD);
}
// Call after moving. Returns 1 when you just went in, -1 when you just came out.
export function crossDoor(s, oldZ) {
  if (!s.door) return 0;
  if (!inHall(s) && oldZ >= DOOR.z && s.z < DOOR.z && inDoorway(s, DOOR.x)) { s.x += SHIFT.x; s.z += SHIFT.z; return 1; }
  if (inHall(s) && s.z > 0) { s.x -= SHIFT.x; s.z -= SHIFT.z; return -1; }
  return 0;
}

export function newBody(x = 0, y = 1, z = 0) {
  return { x, y, z, vx: 0, vy: 0, vz: 0, ground: false, cling: null, chain: 0,
           groundT: 9, airT: 0, clingWait: 0, jumpBuf: 0, event: null };
}

export function spawnPoint() {
  const a = Math.random() * Math.PI * 2, d = 21 + Math.random() * 3;
  return [Math.cos(a) * d, 1.2, Math.sin(a) * d];
}

// Is there something climbable right next to this body? Returns its outward direction.
export function findWall(s, reach = 0.4) {
  const feet = s.y - HALF, head = s.y + HALF;
  let best = null, bestD = reach; const hall = inHall(s);
  if (!hall) for (const c of cyls) {
    if (feet > c.y1 - 0.05 || head < c.y0) continue;
    const dx = s.x - c.x, dz = s.z - c.z, len = Math.hypot(dx, dz) || 0.001;
    const d = len - c.r - RAD;
    if (d < bestD) { bestD = d; best = { nx: dx / len, nz: dz / len, top: c.y1, d }; }
  }
  for (const b of hall ? roomBoxes : boxes) {
    if (feet > b.y1 - 0.05 || head < b.y0) continue;
    const px = Math.max(b.x0, Math.min(b.x1, s.x)), pz = Math.max(b.z0, Math.min(b.z1, s.z));
    const dx = s.x - px, dz = s.z - pz, len = Math.hypot(dx, dz);
    if (len < 0.001) continue;
    const d = len - RAD;
    if (d < bestD) { bestD = d; best = { nx: dx / len, nz: dz / len, top: b.y1, d }; }
  }
  const r = Math.hypot(s.x, s.z);
  if (!hall && feet < RIM_TOP && ARENA - RAD - r < bestD) {
    best = { nx: -s.x / r, nz: -s.z / r, top: 99, d: ARENA - RAD - r };
  }
  return best;
}

// input: {mx, mz} direction to move in the world (length 0 to 1), jump (just pressed), grab (held)
export function step(s, input, dt) {
  s.event = null; s.crossed = 0;
  let { mx, mz } = input;
  const ml = Math.hypot(mx, mz);
  if (ml > 1) { mx /= ml; mz /= ml; }
  s.clingWait = Math.max(0, s.clingWait - dt);
  s.jumpBuf = input.jump ? 0.13 : Math.max(0, s.jumpBuf - dt);

  // Climbing
  const wall = input.grab && s.clingWait <= 0 ? findWall(s) : null;
  if (wall) {
    if (!s.cling) s.event = 'grab';
    s.cling = wall;
    const into = -(mx * wall.nx + mz * wall.nz);     // push at the wall to go up
    const tx = -wall.nz, tz = wall.nx, side = mx * tx + mz * tz;
    s.vx = tx * side * TUNE.climb - wall.nx * wall.d * 8;
    s.vz = tz * side * TUNE.climb - wall.nz * wall.d * 8;
    s.vy = into * TUNE.climb;
    if (wall.top === 99 && s.y - HALF > RIM_TOP - 0.3) s.vy = Math.min(0, s.vy);
    s.chain = 0;
    if (s.jumpBuf > 0) {                              // kick off the wall
      s.vx = wall.nx * TUNE.wallKick + mx * 3;
      s.vz = wall.nz * TUNE.wallKick + mz * 3;
      s.vy = TUNE.jump + 1;
      s.cling = null; s.clingWait = 0.25; s.jumpBuf = 0; s.event = 'jump';
    } else if (into > 0.1 && s.y - HALF > wall.top - 0.25) {   // pop over the top
      s.vy = 5.5; s.vx = -wall.nx * 4; s.vz = -wall.nz * 4;
      s.cling = null; s.clingWait = 0.35;
    }
  } else {
    s.cling = null;
    // Hopping again right after landing builds up speed
    if (s.ground) { s.groundT += dt; if (s.groundT > 0.3) s.chain = 0; }
    const max = (TUNE.run + s.chain * TUNE.chainBonus) * (input.speed || 1);
    const accel = (s.ground ? 65 : 20) * dt;
    let dx = mx * max - s.vx, dz = mz * max - s.vz;
    const dl = Math.hypot(dx, dz);
    if (dl > accel) { dx *= accel / dl; dz *= accel / dl; }
    if (s.ground || ml > 0.05) { s.vx += dx; s.vz += dz; }
    s.airT = s.ground ? 0 : s.airT + dt;
    if (s.jumpBuf > 0 && (s.ground || (s.airT < 0.1 && s.vy <= 0))) {
      if (s.groundT < 0.25 && ml > 0.3) s.chain = Math.min(TUNE.chainMax, s.chain + 1);
      s.vy = TUNE.jump * (s.jumpMul || 1); s.jumpBuf = 0; s.ground = false; s.airT = 1; s.event = 'jump';
    }
    s.vy = Math.max(-30, s.vy - TUNE.gravity * (s.gravMul || 1) * dt);
  }

  // Move in small slices so nobody passes through a wall
  const dist = Math.hypot(s.vx, s.vy, s.vz) * dt;
  const n = Math.max(1, Math.ceil(dist / 0.2));
  const wasGround = s.ground;
  s.ground = false;
  for (let i = 0; i < n; i++) { const z = s.z; moveSlice(s, dt / n); s.crossed += crossDoor(s, z); }
  if (s.ground && !wasGround) s.groundT = 0;
}

function land(s, y, bouncy) {
  s.y = y + HALF;
  if (bouncy) { s.vy = TUNE.bounce; s.event = 'bounce'; }
  else { s.vy = 0; s.ground = true; }
}

function moveSlice(s, dt) {
  const oldFeet = s.y - HALF;
  s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;

  if (s.y - HALF <= 0) land(s, 0, false);

  const hall = inHall(s);
  if (!hall) for (const c of caps) {
    if (s.vy > 0 || oldFeet < c.y - 0.12 || s.y - HALF > c.y) continue;
    if ((s.x - c.x) ** 2 + (s.z - c.z) ** 2 < c.r * c.r) land(s, c.y, c.bouncy);
  }
  if (!hall) for (const c of cyls) {
    const feet = s.y - HALF, head = s.y + HALF;
    if (feet >= c.y1 || head <= c.y0) continue;
    const dx = s.x - c.x, dz = s.z - c.z, len = Math.hypot(dx, dz) || 0.001, min = c.r + RAD;
    if (len >= min) continue;
    if (c.y1 - feet < 0.3 && s.vy <= 0) { land(s, c.y1, false); continue; }
    pushOut(s, dx / len, dz / len, min - len);
  }
  for (const b of hall ? roomBoxes : boxes) {
    if (b.kind === 'door' && s.door && s.z > DOOR.z - 0.4) continue;
    const feet = s.y - HALF, head = s.y + HALF;
    if (feet >= b.y1 || head <= b.y0) continue;
    const px = Math.max(b.x0, Math.min(b.x1, s.x)), pz = Math.max(b.z0, Math.min(b.z1, s.z));
    const dx = s.x - px, dz = s.z - pz, len = Math.hypot(dx, dz);
    if (len >= RAD) continue;
    if (b.y1 - feet < 0.3 && s.vy <= 0) { land(s, b.y1, false); continue; }
    if (head - b.y0 < 0.3 && s.vy > 0) { s.y = b.y0 - HALF; s.vy = 0; continue; }
    if (len > 0.001) { pushOut(s, dx / len, dz / len, RAD - len); continue; }
    // Center is inside the box: leave by the closest side
    const sides = [[s.x - b.x0, -1, 0], [b.x1 - s.x, 1, 0], [s.z - b.z0, 0, -1], [b.z1 - s.z, 0, 1]];
    sides.sort((p, q) => p[0] - q[0]);
    pushOut(s, sides[0][1], sides[0][2], sides[0][0] + RAD);
  }
  if (hall) { hallWalls(s); return; }
  const r = Math.hypot(s.x, s.z), lim = ARENA - RAD;
  if (r > lim) pushOut(s, -s.x / r, -s.z / r, r - lim);
}

function pushOut(s, nx, nz, d) {
  s.x += nx * d; s.z += nz * d;
  const v = s.vx * nx + s.vz * nz;
  if (v < 0) { s.vx -= v * nx; s.vz -= v * nz; }
}

// Used by the camera so it does not go inside scenery
export function solidAt(x, y, z, skipCaps = false) {
  if (inHall({ x })) {
    if (y < 0.15 || y > HALL.high - 0.2 || Math.abs(x - HALL.x) > HALL.half - 0.2 || z > -0.1 || z < 0.2 - HALL.long) return true;
    for (const b of roomBoxes) if (x > b.x0 - .2 && x < b.x1 + .2 && y > b.y0 - .2 && y < b.y1 + .2 && z > b.z0 - .2 && z < b.z1 + .2) return true;
    return false;
  }
  if (y < 0.15 || Math.hypot(x, z) > ARENA - 0.2) return true;
  for (const c of cyls) if (y > c.y0 && y < c.y1 && (x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + 0.2) ** 2) return true;
  if (!skipCaps) for (const c of caps) if (y > c.y - 0.9 && y < c.y + 0.1 && (x - c.x) ** 2 + (z - c.z) ** 2 < c.r * c.r) return true;
  for (const b of boxes) if (x > b.x0 - .2 && x < b.x1 + .2 && y > b.y0 - .2 && y < b.y1 + .2 && z > b.z0 - .2 && z < b.z1 + .2) return true;
  return false;
}

// Walk a camera back from a point. If the line leaves through the open doorway it carries on, on the other side.
export function cameraBack(from, dir, max, open, skipCaps) {
  let { x, y, z } = from, d = 0; const go = 0.12; let good = { x, y, z };
  while (d < max) {
    const oz = z; x -= dir.x * go; y -= dir.y * go; z -= dir.z * go; d += go;
    const p = { x, y, z };
    if (open && !inHall(p) && oz >= DOOR.z && z < DOOR.z && Math.abs(x - DOOR.x) < DOOR.half && y < DOOR.high) { x += SHIFT.x; z += SHIFT.z; }
    else if (open && inHall(p) && z > 0 && Math.abs(x - HALL.x) < DOOR.half && y < DOOR.high) { x -= SHIFT.x; z -= SHIFT.z; }
    const inFrame = open && Math.abs(x - (inHall({ x }) ? HALL.x : DOOR.x)) < DOOR.half && y > 0.15 && y < DOOR.high && Math.abs(z - (inHall({ x }) ? 0 : DOOR.z)) < 0.5;
    if (!inFrame && solidAt(x, y, z, skipCaps)) break;
    good = { x, y, z };
  }
  return { ...good, d };
}
