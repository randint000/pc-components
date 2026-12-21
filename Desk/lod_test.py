"""Play through LOD changes in a clean local browser profile."""
from pathlib import Path
import sys

base = Path(__file__).resolve().parent
sys.path.insert(0, str(base.parent/'work'/'qa'))
from playwright.sync_api import sync_playwright

shots = base/'tests'
shots.mkdir(exist_ok=True)
with sync_playwright() as app:
    browser = app.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',
                                  headless=True, args=['--enable-webgl','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    p = browser.new_page(viewport=dict(width=1440,height=900), reduced_motion='reduce')
    errors, files = [], []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
    p.on('requestfailed', lambda req: errors.append(req.url))
    p.on('request', lambda req: files.append(req.url.split('/')[-1]) if '/cards/' in req.url else None)
    p.add_init_script("localStorage.setItem('cardroom-sound','false')")
    p.goto((base.parent/'outputs/Cardroom/Play.html').as_uri())
    p.set_default_timeout(60000)
    key = p.keyboard.press
    def ready():
        p.wait_for_selector('#loading',state='hidden')
    def shot(name):
        p.wait_for_timeout(1350)
        p.screenshot(path=str(shots/(name+'.png')))
    def pose():
        return p.evaluate("JSON.parse(localStorage.getItem('cardroom-desk'))")
    def change(level):
        p.select_option('#lod', str(level))
        p.wait_for_function("document.querySelector('#lod').disabled===false")
        assert p.input_value('#lod')==str(level) and pose()['level']==level
    def pick():
        p.locator('.pick').first.click()
        p.wait_for_selector('#placement')
        key('Enter')
        p.wait_for_selector('#inspect')
    ready()
    assert '5090' in p.inner_text('#name') and p.input_value('#lod')=='0'
    key('ArrowRight')
    initial = pose()
    p.click('#star')
    key('g')
    key('s')
    shot('lod-5090')
    for n in (1,2,0):
        change(n)
        assert files[-1]==('1-lod%d.js'%n if n else '1.js')
        assert p.get_attribute('#blendLink','href').endswith('LOD%d.blend'%n)
        assert all(p.get_attribute('#'+b,'aria-pressed')=='true' for b in ['spin','float','star'])
    assert initial==pose()
    key('s')
    key('c')
    shot('lod-catalogue')
    for sort in ('full','light'):
        p.select_option('#sort',sort)
        amounts=p.evaluate("""()=>[...document.querySelectorAll('.num')].map(e=>inventory.find(x=>x.id===Number(e.textContent)).lods?.[document.querySelector('#sort').value==='full'?0:2]??null)""")
        tiered = p.evaluate("inventory.filter(x=>x.lods).length")
        ranked = [v for v in amounts if v is not None]
        assert len(ranked)==min(24,tiered)
        assert amounts[:len(ranked)]==sorted(ranked,reverse=sort=='full')
    p.select_option('#level','1')
    assert p.inner_text('#count')=='1 model'
    pick()
    assert pose()['level']==1
    key('c')
    p.select_option('#section','Motherboards')
    assert p.is_visible('.noresults')
    p.select_option('#level','2')
    boards = p.evaluate("inventory.filter(x=>x.group==='Motherboards').length")
    assert int(p.inner_text('#count').replace(',','').split()[0])==boards>=11
    p.fill('#query','P7P55D' if boards>=72 else 'P5Q3')
    shot('lod-boards')
    pick()
    assert pose()['level']==2 and p.is_disabled('#spin')
    key('g')
    p.click('[data-view=front]')
    change(0)
    shot('lod-motherboard')
    key('Escape')
    change(2)
    saved=pose()
    p.reload()
    ready()
    assert pose()==saved and p.input_value('#lod')=='2' and files[-1].endswith('-lod2.js')
    key('c')
    p.select_option('#level','original')
    p.fill('#query','voodoo2')
    pick()
    assert p.is_hidden('#lod') and p.is_visible('#blendLink')
    key('c')
    p.click('#clear')
    assert all(p.input_value('#'+s)=='' for s in ['level','sort','query','section'])
    p.set_viewport_size(dict(width=390,height=844))
    shot('lod-mobile')
    assert p.evaluate("document.querySelector('#library').scrollWidth<=document.querySelector('#library').clientWidth")
    assert not errors,errors
    print('PASS detail filters, mesh requests, sort, favourites, fan state, studio, desk, restore and original',files)
    browser.close()
