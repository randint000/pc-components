"""Convert the public motherboard scenes to the same triangle format as the GPU viewer."""
import bpy, math, numpy as np, sys, json, base64, zlib
from pathlib import Path
from collections import Counter
root=Path(__file__).resolve().parent.parent
out=root/'outputs'/'Cardroom'/'cards'
out.mkdir(exist_ok=True,parents=True)

def convert(path,number):
    bpy.ops.wm.open_mainfile(filepath=str(path),load_ui=False,use_scripts=False)
    scene=bpy.context.scene
    assert not bpy.data.libraries and not any(im.filepath for im in bpy.data.images if im.source=='FILE')
    assert len([o for o in scene.objects if o.type=='CAMERA'])==5
    assert len(scene.objects['LGA775 formed gold spring contacts · 775'].data.vertices)==775*24
    graph=bpy.context.evaluated_depsgraph_get()
    mats={}
    def matnum(m):
        if m.name not in mats:
            mats[m.name]=[len(mats),*[round(q,6) for q in (*m.diffuse_color[:3],m.metallic,m.roughness)],0]
        return mats[m.name][0]
    def grab(items,key,n,t):
        ar=np.empty(len(items)*n,dtype=t)
        items.foreach_get(key,ar)
        return ar.reshape(-1,n) if n>1 else ar
    positions=[];normals=[];indices=[]
    for o in scene.objects:
        if o.type not in ('MESH','FONT','CURVE','SURFACE') or o.hide_render or o.name=='Studio tabletop':continue
        if any(c.name=='Studio' for c in o.users_collection):continue
        ob=o.evaluated_get(graph)
        mesh=ob.to_mesh()
        try:
            if not mesh or not len(mesh.loop_triangles):continue
            lut=np.array([matnum(m) for m in mesh.materials],dtype='u1')
            idx=grab(mesh.loop_triangles,'vertices',3,'i4').ravel()
            loops=grab(mesh.loop_triangles,'loops',3,'i4').ravel()
            mid=grab(mesh.loop_triangles,'material_index',1,'i4')
            xyz=grab(mesh.vertices,'co',3,'f4')
            norm=grab(mesh.corner_normals,'vector',3,'f4')
            matrix=np.asarray(ob.matrix_world,dtype='f4')
            xyz=xyz@matrix[:3,:3].T+matrix[:3,3]
            norm=norm@np.linalg.inv(matrix[:3,:3])
            norm/=np.maximum(np.linalg.norm(norm,axis=1,keepdims=True),1e-9)
            positions.append(xyz[idx])
            normals.append(norm[loops])
            indices.append(lut[mid])
        finally:
            ob.to_mesh_clear()
    pos=np.concatenate(positions)[:,[0,2,1]];pos[:,2]*=-1
    nor=np.concatenate(normals)[:,[0,2,1]];nor[:,2]*=-1
    mid=np.concatenate(indices)
    assert len(mats)<256 and np.isfinite(pos).all() and np.isfinite(nor).all()
    lo=pos.min(0);hi=pos.max(0)
    assert .14<max(hi-lo)<.4,(lo,hi)
    step=(hi-lo)/65535.
    xyz=np.rint((pos-lo)/step).clip(0,65535).astype('<u2')
    nrm=np.rint(nor*127).clip(-127,127).astype('i1')
    raw=xyz.tobytes()+nrm.tobytes()+mid.tobytes()
    h=dict(m=mats,p=[[len(mid),lo.tolist(),step.tolist(),[0,0,0],0]],lo=lo.tolist(),hi=hi.tolist(),size=len(raw))
    enc=base64.b64encode(zlib.compress(raw,5)).decode('ascii')
    (out/f'{number}.js').write_text('window.receiveCard('+str(number)+','+json.dumps(h,separators=(',',':'))+',"'+enc+'");','ascii')
    print(number,path.name,len(scene.objects),len(mid),len(enc),((hi-lo)*1000).round(1),flush=True)

for n,path in enumerate(sorted((root/'Models'/'16 Motherboards').glob('*.blend')),2001):
    convert(path,n)
