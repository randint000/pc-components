"""Build the offline catalogue from the same manifest that drives the download pages."""
import csv, json, shutil
from pathlib import Path

root = Path(__file__).resolve().parents[1]
out = root / 'outputs' / 'Cardroom'
(out / 'thumbs').mkdir(parents=True, exist_ok=True)
data = []
with (root / 'Inventory.csv').open(encoding='utf-8-sig', newline='') as manifest:
    for r in csv.DictReader(manifest):
        x = {k: r[k] for k in ('name', 'group', 'variant', 'family', 'bus', 'style', 'basis', 'path')}
        preview = root / r['preview']
        x.update(id=int(r['i']), dims=[float(r[k]) for k in ('l','h','t')],
                 thumb=f"thumbs/{r['i']}{preview.suffix}")
        assert (root / r['path']).is_file()
        shutil.copyfile(preview, out / x['thumb'])
        data.append(x)
assert len({x['id'] for x in data}) == len(data)
(out / 'catalog.js').write_text('window.inventory=' + json.dumps(data, separators=(',', ':')) + ';', encoding='ascii')
print(f'Built {len(data)} catalogue entries.')
