"""Write the per-family download pages and the Blender release archive."""
from collections import defaultdict
from pathlib import Path
from urllib.parse import quote
import csv
import hashlib
import zipfile

root = Path(__file__).resolve().parents[1]
catalogue = root / 'catalogue'
catalogue.mkdir(exist_ok=True)
raw = 'https://raw.githubusercontent.com/randint000/pc-components/main/'
with (root / 'Inventory.csv').open(encoding='utf-8-sig', newline='') as f:
    rows = list(csv.DictReader(f))
groups = defaultdict(list)
for row in rows:
    groups[Path(row['path']).parent.name].append(row)
assert len(set(r['path'] for r in rows)) == len(rows)
assert len(set(r['i'] for r in rows)) == len(rows)
pages = []
index = ['# PC Components catalogue', '',
         f"Browse {len(rows):,} Blender models by family. To search all families at once, open the [inventory](../Inventory.csv) or use the Cardroom viewer.", '',
         'Select **Preview** to see a still image or **Download .blend** to get an editable model from GitHub. Each model opens on its own.', '',
         '| Family | Models |', '| :-- | --: |']
for group, entries in sorted(groups.items()):
    name = group[3:]
    filename = group[:2] + '.md'
    index.append(f'| [{name}]({filename}) | {len(entries)} |')
    lines = [f'# {name}', '', '[All families](README.md) · [Usage and credit](../CREDITS.md)', '',
             'The reference column describes what informed each reconstruction. Dimensions and details may differ from the physical part.', '',
             '| ID | Model | Variant | Reference | Preview | Blender |', '| --: | :-- | :-- | :-- | :-- | :-- |']
    for r in entries:
        model = r['name'].replace('|', '&#124;')
        variant = r['variant'].replace('|', '&#124;')
        ident = r['i'].zfill(4)
        preview = quote(r['preview'])
        path = quote(r['path'])
        lines.append(f"| {ident} | {model} | {variant} | {r['basis']} | [Preview](../{preview}) | [Download .blend]({raw}{path}) |")
    pages.append(catalogue / filename)
    pages[-1].write_text('\n'.join(lines) + '\n', encoding='utf8', newline='\n')
pages.append(catalogue / 'README.md')
pages[-1].write_text('\n'.join(index) + '\n', encoding='utf8', newline='\n')

names = ['Inventory.csv', 'Models/SHA256SUMS', 'CREDITS.md', 'LICENSE', 'licenses/CC-BY-4.0.txt']
names += [p.relative_to(root).as_posix() for p in pages]
sums = {}
for row in sorted(rows, key=lambda r: r['path']):
    path = row['path']
    names.extend([path, row['preview']])
    sums[path] = hashlib.sha256((root / path).read_bytes()).hexdigest()
(root / 'Models/SHA256SUMS').write_text(''.join(f'{h}  {p}\n' for p, h in sums.items()), encoding='utf8', newline='\n')
assert len(set(names)) == len(names)
dest = root / 'outputs' / 'PC-Components-Blender.zip'
dest.parent.mkdir(exist_ok=True)
with zipfile.ZipFile(dest, 'w', compression=zipfile.ZIP_STORED) as archive:
    for path in names:
        archive.write(root / path, 'PC Components/' + path)
with zipfile.ZipFile(dest) as archive:
    assert len(archive.namelist()) == len(names) and archive.testzip() is None
    for path, digest in sums.items():
        assert hashlib.sha256(archive.read('PC Components/' + path)).hexdigest() == digest
with dest.open('rb') as f:
    print('Verified', len(sums), 'models,', dest.stat().st_size, 'bytes, SHA256', hashlib.file_digest(f,'sha256').hexdigest())
