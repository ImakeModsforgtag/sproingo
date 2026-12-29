// Sandbox numbers, shared by the server and the browser. Change these to rebalance the mode.
export const WEAPONS = [
  { name: 'Seed Popper', wait: 0.12, speed: 45, drop: 0, dmg: 12, color: '#d8f06a' },
  { name: 'Berry Blaster', wait: 0.7, speed: 26, drop: 14, dmg: 75, blast: 5, color: '#ff5f7a' },
  { name: 'Puff Cannon', wait: 0.6, speed: 0, drop: 0, dmg: 5, cone: 10, color: '#d5f1ff' },
  { name: 'Bubbler', wait: 0.35, speed: 20, drop: 0, dmg: 0, bubble: 3, color: '#a8d8ff' },
  { name: 'Piggy Popper', wait: 0.4, speed: 24, drop: 12, dmg: 55, blast: 3.5, color: '#e8a25c', special: true }
];
export const KINDS = [
  { name: 'Turnling', hp: 40, size: 1, speed: 0.35 },                                     // wanders, runs when hit
  { name: 'Grumproot', hp: 60, size: 1.1, speed: 0.6, chase: true, bonk: 14 },             // chases and bonks
  { name: 'Fizzgourd', hp: 25, size: 1, speed: 0.72, chase: true, boom: 4.5 },             // runs up and bursts
  { name: 'Big Beet', hp: 400, size: 2.4, speed: 0.42, chase: true, bonk: 30 },            // the boss
  { name: 'Boomberries', hp: 1, size: 0.9, speed: 0 }                                      // explodes when hit
];
export const BERRY = 4;
