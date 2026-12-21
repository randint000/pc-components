"""Evaluate finished Blender scenes for the offline Cardroom mesh reader."""
import base64
import json
from pathlib import Path
import sys
import zlib

import bpy
import numpy as np

# Keep every socket spring, the traces and the solder-side layout in the lightweight mesh.
# Dense sub-millimetre rings, fillets, plastic pockets and pin solder use the full tier only.
FINE = ('Tented via rings', 'Exposed via annuli', 'Reflow fillets and nickel end caps',
        'molded contact pockets', 'through-hole solder', 'connector solder joints')
ROTORS = ('Fan 1 / rotation pivot', 'Fan 2 / rotation pivot')


def grab(items, key, n, dtype):
    a = np.empty(len(items) * n, dtype=dtype)
    items.foreach_get(key, a)
    return a.reshape(-1, n) if n > 1 else a


def axes(a):
    return a[..., [0, 2, 1]] * np.array([1, 1, -1], dtype='f4')


def export(job, path):
    bpy.ops.wm.open_mainfile(filepath=job['source'], load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    scene.frame_set(1)
    graph = bpy.context.evaluated_depsgraph_get()
    studio = bpy.data.collections.get('Studio')
    skip = set(studio.all_objects) if studio else set()
    groups = {None: []}
    rotors = {}
    for name in ROTORS:
        rotor = scene.objects.get(name)
        if rotor:
            groups[rotor] = []
            rotors.update(dict.fromkeys(rotor.children_recursive, rotor))
    materials = {}

    def material(m):
        if m.name not in materials:
            colors = (*m.diffuse_color[:3], m.metallic, m.roughness)
            materials[m.name] = [len(materials), *[round(x, 6) for x in colors], 0]
        return materials[m.name][0]

    for o in scene.objects:
        if o.type not in ('MESH', 'FONT', 'CURVE', 'SURFACE') or o.hide_render or o in skip or o.name == 'Studio tabletop':
            continue
        ob = o.evaluated_get(graph)
        mesh = ob.to_mesh()
        try:
            if not mesh or not len(mesh.loop_triangles):
                continue
            lookup = np.array([material(m) for m in mesh.materials], dtype='u1')
            if not len(lookup):
                raise ValueError('Missing material on ' + o.name)
            tris = mesh.loop_triangles
            vertices = grab(tris, 'vertices', 3, 'i4').ravel()
            loops = grab(tris, 'loops', 3, 'i4').ravel()
            mid = lookup[grab(tris, 'material_index', 1, 'i4')]
            mat = np.asarray(ob.matrix_world, dtype='f4')
            pos = grab(mesh.vertices, 'co', 3, 'f4') @ mat[:3, :3].T + mat[:3, 3]
            normals = grab(mesh.corner_normals, 'vector', 3, 'f4') @ np.linalg.inv(mat[:3, :3])
            normals /= np.maximum(np.linalg.norm(normals, axis=1, keepdims=True), 1e-9)
            fine = any(match in o.name for match in FINE)
            groups[rotors.get(o)].append((axes(pos)[vertices], axes(normals)[loops], mid, fine))
        finally:
            ob.to_mesh_clear()
    assert 0 < len(materials) < 256
    for key, target in job['files'].items():
        parts, blobs = [], []
        for rotor, objects in groups.items():
            selected = [obj for obj in objects if not (job['board'] and key == '2' and obj[3])]
            pos, norm, mid = [np.concatenate(values) for values in list(zip(*selected))[:3]]
            assert np.isfinite(pos).all() and np.isfinite(norm).all()
            if rotor is None:
                origin = np.zeros(3, dtype='f4')
                low, high = pos.min(0), pos.max(0)
            else:
                origin = axes(np.asarray(rotor.matrix_world.translation, dtype='f4'))
                low, high = np.minimum(low, pos.min(0)), np.maximum(high, pos.max(0))
                pos -= origin
            lo = pos.min(0)
            step = np.maximum((pos.max(0) - lo) / 65535., 1e-12)
            xyz = np.rint((pos - lo) / step).clip(0, 65535).astype('<u2')
            nrm = np.rint(norm * 127).clip(-127, 127).astype('i1')
            blobs.extend((xyz.tobytes(), nrm.tobytes(), mid.tobytes()))
            parts.append([len(mid), lo.tolist(), step.tolist(), origin.tolist(), int(rotor is not None)])
        assert .05 < max(high - low) < .7, (low, high)
        raw = b''.join(blobs)
        header = dict(m=materials, p=parts, lo=low.tolist(), hi=high.tolist(), size=len(raw))
        encoded = base64.b64encode(zlib.compress(raw, 4)).decode('ascii')
        output = path / target
        code = 'window.receiveCard(%d,%s,"%s");' % (job['id'], json.dumps(header, separators=(',', ':')), encoded)
        output.write_text(code, encoding='ascii')
        print(target, sum(p[0] for p in parts), 'tris', len(parts)-1, 'fans', len(code), 'bytes', flush=True)


if __name__ == '__main__':
    jobs = Path(sys.argv[sys.argv.index('--') + 1])
    for job in json.loads(jobs.read_text(encoding='utf-8')):
        export(job, jobs.parent)
