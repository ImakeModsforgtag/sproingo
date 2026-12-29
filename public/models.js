// Loads every model made in Blender (see the blender folder). Colors are painted on the points, so there are no pictures to load.
import * as THREE from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';

// One material draws everything. Its color only tints the parts marked in Blender (like a gecko's skin), and some parts glow.
export function painted(color = '#fff', extra = {}) {
  const m = new THREE.MeshLambertMaterial({ color, vertexColors: true, ...extra });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vMark;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMark = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vMark;')
      .replace('#include <color_fragment>', 'vec3 paintC = vColor.rgb * vColor.rgb; diffuseColor.rgb = paintC * mix(vec3(1.), diffuse, vMark.x);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = emissive * vMark.x + paintC * vMark.y;');
  };
  m.customProgramCacheKey = () => 'painted'; return m;
}
export const PLAIN = painted();

const shapes = {};
try {
  const file = await new GLTFLoader().loadAsync('./models.glb'); file.scene.updateMatrixWorld(true);
  file.scene.traverse(o => {
    if (!o.isMesh) return; const g = new THREE.BufferGeometry(), p = o.geometry.attributes.position, out = new Float32Array(p.count * 3), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray(out, i * 3);
    g.setAttribute('position', new THREE.BufferAttribute(out, 3)); for (const k of ['normal', 'uv', 'color']) g.setAttribute(k, o.geometry.attributes[k]); g.setIndex(o.geometry.index); g.computeBoundingSphere();
    shapes[o.name || o.parent.name] = g;
  });
} catch (e) { const s = document.getElementById('status'); if (s) s.textContent = 'The game could not load its models. Check your internet and refresh the page.'; throw e; }

export function shape(name) { if (!shapes[name]) throw new Error('No model called ' + name); return shapes[name]; }
export function model(name, material = PLAIN) { const m = new THREE.Mesh(shape(name), material); m.name = name; return m; }
