# Builds every SPROINGO model. Run with Blender 5:
#   blender --background --python build_models.py
# or with the bpy Python package: python build_models.py
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy, time
bpy.ops.wm.read_factory_settings(use_empty=True)
import characters, props
from kit import ALL
for step in (characters.gecko, characters.pigs, characters.veggies, characters.plush, props.guns, props.items, props.garden, props.hall):
    t = time.time(); step(); print(f'{step.__name__:9} {time.time() - t:5.1f}s', flush=True)
print({k: o['tris'] for k, o in ALL.items()}, 'total', sum(o['tris'] for o in ALL.values()))
bpy.ops.export_scene.gltf(filepath=os.path.join(HERE, '..', 'public', 'models.glb'), export_format='GLB', export_yup=True, export_apply=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_texcoords=True, export_normals=True, export_materials='EXPORT', export_animations=False, export_extras=False)
# Line the models up like a toy shelf, then save a .blend you can open and edit
x = 0
for name, o in ALL.items():
    if name.startswith('garden') or name == 'hall': o.location = (0, 90 if name != 'hall' else 160, 0); continue
    w = max(o.dimensions.x, .5); o.location = (x + w / 2, 0, 0); x += w + .5
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'sproingo_models.blend'), compress=True)
