// Player names. The server checks every name, so changing the web page can't get around it.
import { RegExpMatcher, englishDataset, englishRecommendedTransformers } from 'obscenity';

const NAME_A = ['Bouncy', 'Zippy', 'Wobbly', 'Sneaky', 'Turbo', 'Fuzzy', 'Mighty', 'Loopy', 'Cosmic', 'Sleepy', 'Jumpy', 'Silly'];
const NAME_B = ['Noodle', 'Pickle', 'Waffle', 'Button', 'Biscuit', 'Comet', 'Pebble', 'Muffin', 'Rocket', 'Sprout', 'Nugget', 'Turnip'];
const pick = a => a[Math.floor(Math.random() * a.length)];
export const NAME_MAX = 14;
export const randomName = () => `${pick(NAME_A)} ${pick(NAME_B)}`;

const matcher = new RegExpMatcher({ ...englishDataset.build(), ...englishRecommendedTransformers });
function rude(name) {
  const plain = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (matcher.hasMatch(plain) || matcher.hasMatch(plain.replace(/[_-]/g, ' '))) return true;
  // Catch words spelled out with gaps, like "b a d"
  const bits = plain.split(/[ _-]+/);
  return bits.filter(b => b.length < 3).length >= 2 && matcher.hasMatch(bits.join(''));
}

// Returns { name, why }. why is set when the name was swapped for a random one.
export function checkName(raw) {
  const name = String(raw ?? '').slice(0, 60).replace(/[^A-Za-z0-9À-ÖØ-öø-ÿ _-]/g, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX).trim();
  if ((name.match(/[A-Za-zÀ-ÖØ-öø-ÿ]/g) || []).length < 2) return { name: randomName(), why: 'Names need at least 2 letters, so you got a random one.' };
  if ((name.match(/\d/g) || []).length > 4) return { name: randomName(), why: 'Names can have up to 4 numbers, so you got a random one.' };
  if (rude(name)) return { name: randomName(), why: "That name isn't allowed, so you got a random one." };
  return { name, why: '' };
}
export function uniqueName(name, taken) {
  const used = new Set([...taken].map(n => n.toLowerCase())); if (!used.has(name.toLowerCase())) return name;
  for (let i = 2; ; i++) { const n = `${name.slice(0, NAME_MAX - 3).trim()} ${i}`; if (!used.has(n.toLowerCase())) return n; }
}
