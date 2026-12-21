# Blender 5.x background conversion. One local script/data blob per original
# collection so the viewer works directly from a file URL, even offline.
import bpy,sys,os,json,csv,numpy as np,zlib,base64,shutil,time,traceback
from pathlib import Path
here=Path(__file__).resolve().parent
source=here.parent
dest=source/'outputs'/'Cardroom'
cards=dest/'cards'
cards.mkdir(exist_ok=True,parents=True)
db=[d for d in csv.DictReader(open(source/'Inventory.csv',encoding='utf-8-sig')) if d['group']!='Motherboards']
def js(obj): return json.dumps(obj,ensure_ascii=True,separators=(',',':'))
def packed(c):
    mats={}; parts=[]; blobs=[]; lo=np.full(3,100.);hi=-lo
    for o in c.objects:
        mesh=o.data; count=len(mesh.loop_triangles)
        if not count:continue
        origin=np.array(o.location,dtype='f4')
        # Blender z up -> Y up, logo face up, mounting plate at left
        origin=origin[[0,2,1]]*[1,1,-1]
        rot=o.name.startswith(('Impeller','Centrifugal rotor'))
        lut=[]
        for m in mesh.materials:
            key=m.name.split('.')[0]
            if key not in mats:
                bs=m.node_tree.nodes.get('Principled BSDF')
                glow=bs.inputs['Emission Strength'].default_value if bs and max(bs.inputs['Emission Color'].default_value[:3])>0 else 0
                mats[key]=[len(mats),*[round(q,6) for q in (*m.diffuse_color[:3],m.metallic,m.roughness,glow)]]
            lut.append(mats[key][0])
        def grab(obj,key,stride,tp):
            a=np.empty(len(obj)*stride,dtype=tp);obj.foreach_get(key,a)
            return a.reshape(-1,stride) if stride>1 else a
        idx=grab(mesh.loop_triangles,'vertices',3,'i4').ravel()
        loops=grab(mesh.loop_triangles,'loops',3,'i4').ravel()
        mid=grab(mesh.loop_triangles,'material_index',1,'i4')
        pos=grab(mesh.vertices,'co',3,'f4')[:,[0,2,1]];pos[:,2]*=-1
        nor=grab(mesh.corner_normals,'vector',3,'f4')[:,[0,2,1]];nor[:,2]*=-1
        if not rot:pos+=origin;origin=np.zeros(3)
        p0=pos.min(0);p1=pos.max(0);scale=np.maximum(p1-p0,1e-9)/65535.
        hi=np.maximum(hi,p1+origin);lo=np.minimum(lo,p0+origin)
        xyz=np.rint((pos-p0)/scale).clip(0,65535).astype('<u2')[idx]
        nrm=np.rint(nor*127).clip(-127,127).astype('i1')[loops]
        mat=np.array(lut,dtype='u1')[mid]
        blobs.extend([xyz.tobytes(),nrm.tobytes(),mat.tobytes()])
        parts.append([count,p0.tolist(),scale.tolist(),origin.tolist(),int(rot)])
    assert len(mats)<=255 and len(parts)>0
    raw=b''.join(blobs)
    assert 0.001<max(hi-lo)<1.
    header=dict(m=mats,p=parts,lo=lo.tolist(),hi=hi.tolist(),size=len(raw))
    enc=base64.b64encode(zlib.compress(raw,5)).decode('ascii')
    return header,enc
def run():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    args=sys.argv[sys.argv.index('--')+1:]
    selected=set()
    for q in args:
        if '-' in q:
            a,b=map(int,q.split('-'));selected.update(range(a,b+1))
        else:selected.add(int(q))
    start=time.time();count=0
    for d in sorted(db,key=lambda d: (int(d['i']) not in (1011,1015,1,1014,930,436,777,390,26,1018,750),int(d['i']))):
        i=int(d['i'])
        if selected and i not in selected:continue
        if (source/'Models'/'LOD'/str(i).zfill(4)).is_dir():continue
        target=cards/f'{i}.js'
        if target.is_file() and 'FORCE_CARDS' not in os.environ:continue
        try:
            with bpy.data.libraries.load(str(source/d['path']),link=False) as (lib,objects):
                objects.collections=[name for name in lib.collections if name!='Studio']
            c=objects.collections[0];assert c['i']==i
            header,blob=packed(c)
            tmp=target.with_suffix('.partial')
            tmp.write_text('window.receiveCard('+str(i)+','+js(header)+',"'+blob+'");','ascii')
            tmp.replace(target)
            count+=1
            if count<=12 or count%50==0:print(i,count,len(blob),round(time.time()-start,2),flush=True)
        except Exception as e:
            print('FAIL',i,e,flush=True);raise
        finally:
            bpy.data.batch_remove(list(bpy.data.collections)+list(bpy.data.objects)+list(bpy.data.meshes)+list(bpy.data.materials))
    print('FINISHED',count,time.time()-start,flush=True)
run()
