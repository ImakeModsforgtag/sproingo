// Makes models.glb smaller for phones. Needs: npm i @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { quantize, weld, prune, dedup } from '@gltf-transform/functions';
const file = process.argv[2], io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(file);
for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) { const c = p.getAttribute('COLOR_0'); if (c) { const n = c.getCount(), out = new Uint8Array(n * 4), e = []; for (let i = 0; i < n; i++) { c.getElement(i, e); for (let k = 0; k < 3; k++) out[i * 4 + k] = Math.round(Math.min(1, Math.max(0, e[k])) ** .5 * 255); out[i * 4 + 3] = 255; } c.setType('VEC4').setNormalized(true).setArray(out); } p.setMaterial(null); }
await doc.transform(weld(), dedup(), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 8, quantizeColor: 8, quantizationVolume: 'mesh' }), prune({ keepAttributes: true }));
await io.write(file, doc);
