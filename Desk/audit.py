from pathlib import Path
import json,base64,zlib,csv,struct,sys
from PIL import Image
import numpy as np
folder=Path(__file__).resolve().parent.parent/'outputs'/'Cardroom'
db=json.loads((folder/'catalog.js').read_text('ascii').split('=',1)[1][:-1])
assert len(set(d['id'] for d in db))==len(db)==1106
triangles=0;fans=0;withfan=0;big=[]
for k,d in enumerate(db):
 id=d['id']; prefix='window.receiveCard('+str(id)+','
 code=(folder/'cards'/f'{id}.js').read_text('ascii')
 assert code.startswith(prefix) and code.endswith('");')
 head,enc=code[len(prefix):-3].rsplit(',"',1)
 h=json.loads(head);raw=zlib.decompress(base64.b64decode(enc,validate=True))
 assert len(raw)==h['size']
 with Image.open(folder/d['thumb']) as im:
  assert (min(im.size)>500 if d['group']=='Motherboards' else im.size==(540,360))
  im.verify()
 offset=0;spin=0
 size=(np.array(h['hi'])-np.array(h['lo']))*10
 assert np.isfinite(size).all() and min(size)>.001 and max(size)<8
 if max(size)>4.23:big.append((id,size.round(2).tolist()))
 for n,p0,step,pivot,rot in h['p']:
  assert n>0 and all(np.isfinite(a).all() for a in [p0,step,pivot])
  assert max(raw[offset+n*27:offset+28*n])<len(h['m'])
  offset+=28*n;spin+=rot;triangles+=n
 assert len(raw)==offset
 if spin:withfan+=1
 fans+=spin
 if k%200==0:print('VALID',k)
print('OK',len(db),'triangles',triangles,'fans',fans,'withfan',withfan,'big',big)
