from pathlib import Path
import zipfile,hashlib,argparse
from compact import compact_boards
from manifest import ROOM as src, release_files
parser=argparse.ArgumentParser(description='Build and verify the offline Windows viewer archive.')
parser.add_argument('--output',type=Path,default=src.parent/'Cardroom-Windows.zip')
dst=parser.parse_args().output.resolve()
if dst.suffix.lower()!='.zip' or src in dst.parents:
 parser.error('Choose a .zip path outside the runtime folder')
import shutil
for name in ['CREDITS.md','LICENSE','licenses/CC-BY-4.0.txt']:
 (src/name).parent.mkdir(exist_ok=True)
 shutil.copyfile(src.parents[1]/name,src/name)
compact_boards()
files=release_files()
tmp=dst.with_suffix('.zip.partial')
with zipfile.ZipFile(tmp,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=3) as f:
 for item in files:f.write(item,'Cardroom/'+item.relative_to(src).as_posix())
print('Created',len(files),tmp.stat().st_size)
with zipfile.ZipFile(tmp) as z:
 assert len(z.namelist())==len(files)
 assert z.testzip()==None
 for f in files:
  assert f.stat().st_size==z.getinfo('Cardroom/'+f.relative_to(src).as_posix()).file_size
tmp.replace(dst)
with dst.open('rb') as f: print('ZIP verified',hashlib.file_digest(f,'sha256').hexdigest())
