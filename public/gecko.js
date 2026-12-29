// GECKO: SPROINGO's player character, modeled in Blender. The parts are separate so the game can move them.
import * as THREE from 'three';
import { model, painted } from './models.js';

// Other players use the light version, which looks the same from a few steps away
export function makeGecko(color, light = false) {
  const k = light ? '_lite' : '';
  const skin = painted(color), tip = painted('#ffd15c'), root = new THREE.Group(), head = new THREE.Group(), tail = new THREE.Group();
  root.add(head); head.add(model('gecko_body' + k, skin), tail); tail.add(model('gecko_tail' + k, skin), model('gecko_tip' + k, tip));
  const arms = [-1, 1].map(side => {
    const coil = model((side < 0 ? 'gecko_armL' : 'gecko_armR') + k, skin), mitt = new THREE.Group(); mitt.add(model('gecko_hand' + k, skin)); root.add(coil, mitt);
    return { side, coil, mitt, at: new THREE.Vector3(side * 0.8, -0.4, 0.2) };
  });
  return { root, head, tail, arms, skins: [skin], tip };
}
