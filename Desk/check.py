from pathlib import Path
import sys,os,time,traceback
base=Path(__file__).resolve().parent
(base/'tests').mkdir(parents=True,exist_ok=True)
sys.path.insert(0,str(base.parent/'work'/'qa'))
from playwright.sync_api import sync_playwright
url=(base.parent/'outputs'/'Cardroom'/'Play.html').as_uri()
mode=sys.argv[1] if len(sys.argv)>1 else 'beauty'
with sync_playwright() as pl:
 b=pl.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--enable-webgl','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
 p=b.new_page(viewport={'width':1440,'height':900})
 p.set_default_timeout(26000)
 errors=[]
 def error(s):
  print('ERROR:',s,flush=True);errors.append(str(s))
 p.on("pageerror",error)
 p.on('console',lambda m:error(m.text) if m.type=='error' else print(m.text[:160],flush=True))
 p.on('requestfailed',lambda r: error(r.url))
 def snap(name,delay=900):
  p.wait_for_timeout(delay)
  p.screenshot(path=str(base/'tests'/(name+'.jpg')),quality=93)
  print('CAPTURE',name,flush=True)
 p.goto(url,wait_until='load')
 try:
  p.wait_for_selector('#loading',state='hidden',timeout=30000)
  print('GPU',p.evaluate("""()=>{const g=document.querySelector('canvas').getContext('webgl2');return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}"""))
  snap('desk')
  p.keyboard.press('Space');snap('inspect',1700)
  p.keyboard.press('f');snap('rear',1400)
  p.keyboard.press('Escape');p.wait_for_timeout(900)
  p.keyboard.press('c');snap('library')
  p.keyboard.press('Escape')
  p.mouse.move(726,413);p.mouse.wheel(0,1050);p.wait_for_timeout(380);p.mouse.wheel(0,940);snap('wide',1600)
  p.keyboard.press('l');snap('evening',650)
 except Exception:
  print(traceback.format_exc());snap('error')
 b.close()
 assert not errors
