"""Bake motherboard and multi-level geometry from published Blender sources."""
import sys
import json
from pathlib import Path
import tempfile
sys.path.insert(0, str(Path(__file__).resolve().parent))
from manifest import ROOM, inventory
from mesh_export import export

root = ROOM.parents[1]
rows = inventory()
(ROOM/'cards').mkdir(exist_ok=True)
with tempfile.TemporaryDirectory(dir=ROOM.parent) as folder:
    temp = Path(folder)
    for row in rows:
        key = row['id']
        board = row['group']=='Motherboards'
        if board:
            if not row.get('path'):
                continue  # Preserve viewer-only boards from the installed release.
            path = root/row['path']
            sources = {'0':path,'2':path}
        else:
            source_dir = root/'Models/LOD'/str(key).zfill(4)
            if not source_dir.is_dir():
                continue
            sources = {p.stem[-1]:p for p in sorted(source_dir.glob('* - LOD[012].blend'))}
            assert '0' in sources
            row['paths'] = {k:p.relative_to(root).as_posix() for k,p in sources.items()}
        targets = {k:str(key)+('-lod'+k if k!='0' else '')+'.js' for k in sources}
        for path in dict.fromkeys(sources.values()):
            export(dict(source=str(path),board=board,id=key,
                        files={k:f for k,f in targets.items() if sources[k]==path}),temp)
        counts = {}
        for level,name in targets.items():
            with (temp/name).open('rb') as f:
                text = f.read(262144).decode('ascii')
            header,_ = json.JSONDecoder().raw_decode(text,text.index('{'))
            counts[level] = sum(p[0] for p in header['p'])
        assert list(counts.values())==sorted(set(counts.values()),reverse=True)
        row['lods'] = counts
    for file in temp.glob('*.js'):
        file.replace(ROOM/'cards'/file.name)
    index = temp/'catalog.js'
    index.write_text('window.inventory='+json.dumps(rows,separators=(',',':'))+';',encoding='ascii')
    index.replace(ROOM/'catalog.js')
