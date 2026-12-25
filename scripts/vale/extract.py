"""Extract just the CC0 head, eye and hand work meshes. Run from repo root in Blender.
blender -b --factory-startup --disable-autoexec .cache/vale/human_base_meshes_bundle.blend --python-exit-code 1 --python scripts/vale/extract.py
"""
from pathlib import Path
import bpy
import numpy as np

out = Path('.cache/vale')
out.mkdir(parents=True,exist_ok=True)
D = bpy.data
for name in ['Head (Animation) - Realistic','Head (Sculpting) - Realistic','Hand  - Realistic']:
    asset = (D.collections.get(name) or D.objects[name]).asset_data
    print(name, asset.author, asset.license, asset.copyright)
for label, name in [('head','GEO-head_animation_realistic'),('bust','GEO-head_sculpting_realistic'), ('hand','Hand  - Realistic'), ('eye','GEO-head_animation_realistic.sclera.L')]:
    obj = D.objects[name]
    origin = D.objects['GEO-head_animation_realistic.sclera.L'].matrix_world.translation.copy()
    origin.x = D.objects['GEO-head_animation_realistic'].matrix_world.translation.x
    if label == 'bust':
        origin = D.objects['GEO-head_sculpting_realistic.sclera.L'].matrix_world.translation.copy()
        origin.x = obj.matrix_world.translation.x
    if label == 'hand': origin=obj.matrix_world.translation.copy()
    for i in range(2 if label!='eye' else 1):
        if i:
            o = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
            m = o.to_mesh()
        else:
            m = obj.data
        co=np.array([obj.matrix_world@v.co-origin for v in m.vertices])*1000
        co=co[:,[0,2,1]]
        co[:,2]*=-1
        m.calc_loop_triangles()
        tris=np.array([p.vertices[:] for p in m.loop_triangles],dtype=np.int32)
        slots=max(len(p.vertices) for p in m.polygons)
        faces=np.array([list(p.vertices)+[-1]*(slots-len(p.vertices)) for p in m.polygons],dtype=np.int32)
        print(label,i,len(co),co.min(axis=0),co.max(axis=0), np.unique([len(p.vertices) for p in m.polygons],return_counts=True))
        np.savez(out/f'{label}{i}.npz',v=co,f=tris,q=faces)
        if i: o.to_mesh_clear()
