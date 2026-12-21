"""Check every mesh, including optional detail levels, against the viewer catalogue."""
import base64, json, zlib
import numpy as np
from PIL import Image
from manifest import inventory, meshes, thumbnail

db = inventory()
triangles = fans = count = 0
for row in db:
    with Image.open(thumbnail(row)) as im:
        assert im.size == (540,360)
        im.verify()
    prefix = 'window.receiveCard(%d,' % row['id']
    for path, expected in meshes(row):
        code = path.read_text('ascii')
        assert code.startswith(prefix) and code.endswith('");'), path
        head,enc = code[len(prefix):-3].rsplit(',"',1)
        h = json.loads(head)
        raw = zlib.decompress(base64.b64decode(enc,validate=True))
        assert len(raw) == h['size']
        size = (np.array(h['hi'])-np.array(h['lo']))*10
        assert np.isfinite(size).all() and min(size)>.001 and max(size)<8
        offset = spin = 0
        for n,p0,step,pivot,rot in h['p']:
            assert n>0 and all(np.isfinite(a).all() for a in [p0,step,pivot])
            assert max(raw[offset+n*27:offset+28*n]) < len(h['m'])
            offset += 28*n
            spin += rot
            triangles += n
        assert len(raw)==offset and (expected is None or offset==expected*28), path
        if row['id']==1 and expected:
            assert spin==2, path
        fans += spin
        count += 1
print('OK',len(db),'models,',count,'meshes,',triangles,'triangles,',fans,'fan pivots across all levels')
