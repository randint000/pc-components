"""Run in a clean background Blender 5.3 session to check collections and source paths."""
from pathlib import Path
import csv
import bpy
root=Path(__file__).resolve().parent.parent
bpy.ops.wm.read_factory_settings(use_empty=True)
with (root/'Inventory.csv').open(encoding='utf-8-sig', newline='') as inventory:
    models = {root / row['path']: row for row in csv.DictReader(inventory)}
assert set((root / 'Models').rglob('*.blend')) == set(models) | set((root / 'Models/LOD').rglob('*.blend'))
count=0
for path, row in sorted(models.items()):
    board = row['group'] == 'Motherboards'
    with bpy.data.libraries.load(str(path),link=False) as (src,dst):
        assert len(src.scenes)==1 and len(src.cameras)==(5 if board else 1),path
        assert set(src.images) <= ({"Render Result", "Viewer Node"} if board else set()),path
        if board:
            dst.scenes=src.scenes[:]
        else:
            dst.collections=[c for c in src.collections if c!='Studio']
    if board:
        sc=dst.scenes[0]
        assert all(im.source=='VIEWER' and not im.filepath and not im.packed_file for im in bpy.data.images),path
        socket = row['bus'].removeprefix('LGA')
        contacts = f"LGA{socket} formed gold spring contacts · {socket}"
        amd = {"AM3": 941, "AM3+": 942, "FM1": 905, "FM2": 904, "FM2+": 906}
        if socket in amd:
            positions = amd[socket]
            contacts = f"{socket} recessed contacts · {positions}"
            assert len(sc.objects[contacts].data.vertices) == positions * 16, path
        assert len(sc.objects) > 500 and contacts in sc.objects, path
        assert not any(t.use_module for t in bpy.data.texts)
        bpy.ops.wm.read_factory_settings(use_empty=True)
    else:
        col=dst.collections[0]
        assert col['i']==int(path.name[:4]) and col.preview and col.preview.image_size[0]==256,path
        assert len(col.objects) and all(len(o.data.polygons)>0 for o in col.objects)
        assert len(bpy.data.texts)==0
        bpy.data.batch_remove(list(bpy.data.collections)+list(bpy.data.objects)+list(bpy.data.meshes)+list(bpy.data.materials))
    count+=1
    if count%100==0:print('Verified',count,flush=True)
print('Passed',count,flush=True)
