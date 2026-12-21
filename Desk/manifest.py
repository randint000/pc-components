"""Common runtime inventory and explicit public release allowlist."""
from pathlib import Path
import json

ROOM = Path(__file__).resolve().parents[1] / 'outputs' / 'Cardroom'


def inventory():
    text = (ROOM/'catalog.js').read_text(encoding='ascii').strip()
    assert text.startswith('window.inventory=') and text.endswith(';')
    rows = json.loads(text.split('=',1)[1][:-1])
    assert rows and len({x['id'] for x in rows}) == len(rows)
    for row in rows:
        assert type(row['id']) is int and row['id'] > 0
        if 'lods' in row:
            tiers = row['lods']
            assert '0' in tiers and set(tiers) <= {'0','1','2'}
            counts = [tiers[k] for k in sorted(tiers)]
            assert counts == sorted(set(counts), reverse=True)
    return rows


def meshes(row):
    for level, count in row.get('lods', {'0':None}).items():
        suffix = '' if level=='0' else '-lod'+level
        yield ROOM/'cards'/f"{row['id']}{suffix}.js", count


def thumbnail(row):
    return ROOM/'thumbs'/f"{row['id']}.jpg"


def release_files():
    files = [ROOM/name for name in ('Play.html','Cardroom.exe','catalog.js','play.js','room.css',
             'WebView2Loader.dll','Microsoft.Web.WebView2.WinForms.dll','Microsoft.Web.WebView2.Core.dll',
             'Read me.txt','Three license.txt','WebView2 license.txt','WebView2 notices.txt',
             'CREDITS.md','LICENSE','licenses/CC-BY-4.0.txt')]
    for row in inventory():
        files.append(thumbnail(row))
        files.extend(path for path,_ in meshes(row))
    for path in files:
        assert path.is_file() and path.stat().st_size > 0, path
    return sorted(files)
