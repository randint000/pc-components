"""Reduce distribution size without changing any quantized vertex, normal or material."""
import base64
import json
import zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from manifest import inventory, meshes


def compact(path: Path):
    # Board files have one immobile triangle batch. Skip multipart meshes.
    with path.open('rb') as stream:
        if b'"deltaXYZ":1' in stream.read(8192):
            return 0
    code = path.read_bytes()
    start, payload = code[:-3].rsplit(b',"', 1)
    header = json.loads(start.split(b',', 1)[1])
    if 'deltaXYZ' in header or len(header['p']) != 1:
        return 0
    n = header['p'][0][0]
    raw = zlib.decompress(base64.b64decode(payload, validate=True))
    if len(raw) != n * 28 or len(raw) != header['size'] or not code.endswith(b'");'):
        raise ValueError(f'Invalid board data in {path}')
    # Store each axis independently. Differences wrap modulo 65536.
    xyz = np.frombuffer(raw, dtype='<u2', count=9*n).reshape(-1, 3)
    deltas = np.empty((3, 3*n), dtype='<u2')
    deltas[:, 0] = xyz[0]
    np.subtract(xyz[1:].T, xyz[:-1].T, out=deltas[:, 1:])
    packed = zlib.compress(deltas.tobytes() + raw[18*n:], 4)
    restored = zlib.decompress(packed)
    axes = np.frombuffer(restored, dtype='<u2', count=9*n).reshape(3, -1)
    positions = np.cumsum(axes, axis=1, dtype='<u2').T
    if not np.array_equal(xyz, positions) or raw[18*n:] != restored[18*n:]:
        raise ValueError(f'Vertex data changed in {path}')
    result = start[:-1] + b',"deltaXYZ":1},"' + base64.b64encode(packed) + b'");'
    if len(result) >= len(code):
        return 0
    tmp = path.with_suffix('.js.partial')
    tmp.write_bytes(result)
    tmp.replace(path)
    return len(code) - len(result)


def compact_boards():
    paths = [file for row in inventory() if row['group'] == 'Motherboards'
             for file, _ in meshes(row)]
    with ThreadPoolExecutor(max_workers=4) as pool:
        saved = sum(pool.map(compact, paths))
    print('Board mesh bytes saved:', saved, flush=True)


if __name__ == '__main__':
    compact_boards()
