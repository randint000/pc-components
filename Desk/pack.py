from pathlib import Path
import zipfile,hashlib
src=Path(__file__).resolve().parent.parent/'outputs'/'Cardroom'
dst=src.parent/'Cardroom-Windows.zip'
root=src.parents[1]
import shutil
for name in ('CREDITS.md','LICENSE','licenses/CC-BY-4.0.txt'):
 (src/name).parent.mkdir(exist_ok=True)
 shutil.copyfile(root/name,src/name)
shutil.copyfile(root/'docs/Controls.txt',src/'Read me.txt')
files=sorted(x for x in src.rglob('*') if x.is_file())
assert len(list((src/'cards').glob('*.js')))==1106==len(list((src/'thumbs').glob('*.*')))
for name in ['Play.html','Cardroom.exe','catalog.js','play.js','room.css','WebView2Loader.dll','Microsoft.Web.WebView2.WinForms.dll','Microsoft.Web.WebView2.Core.dll','Read me.txt']:
 assert (src/name).is_file() and (src/name).stat().st_size>0
with zipfile.ZipFile(dst,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=3) as f:
 for item in files:f.write(item,'Cardroom/'+item.relative_to(src).as_posix())
print('Created',len(files),dst.stat().st_size)
with zipfile.ZipFile(dst) as z:
 assert len(z.namelist())==len(files)
 assert z.testzip()==None
 for f in files:
  assert f.stat().st_size==z.getinfo('Cardroom/'+f.relative_to(src).as_posix()).file_size
print('ZIP verified',hashlib.sha256(dst.read_bytes()).hexdigest())
