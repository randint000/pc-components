"""Refresh the public inventory while retaining installed viewer-only models."""
import csv
import json
from pathlib import Path
import shutil
from PIL import Image, ImageOps
from manifest import ROOM, inventory, thumbnail

root = ROOM.parents[1]
catalog = ROOM / 'catalog.js'
(ROOM / 'thumbs').mkdir(parents=True, exist_ok=True)
data = {r['id']:r for r in inventory()} if catalog.is_file() else {}
seen = set()
with (root/'Inventory.csv').open(encoding='utf-8-sig', newline='') as manifest:
    for r in csv.DictReader(manifest):
        key = int(r['i'])
        assert key not in seen and (root/r['path']).is_file()
        seen.add(key)
        row = data.get(key, {})
        row.update({k:r[k] for k in ('name','group','variant','family','bus','style','basis','path')})
        row.update(id=key, dims=[float(r[k]) for k in ('l','h','t')])
        row.pop('thumb',None)
        preview = root/r['preview']
        if key==1:
            row.update(name='RTX 5090 Founders Edition',basis='Reference study')
            preview = root/'Previews/LOD/0001-studio.jpg'
        target = thumbnail(row)
        if preview.suffix.lower()=='.jpg':
            shutil.copyfile(preview, target)
        else:
            with Image.open(preview) as img:
                ImageOps.pad(img.convert('RGB'),(540,360),color='#abb0b4').save(target,quality=93)
        data[key]=row
catalog.write_text('window.inventory='+json.dumps(list(data.values()),separators=(',',':'))+';', encoding='ascii')
print('Catalogue refreshed',len(data),'models')
