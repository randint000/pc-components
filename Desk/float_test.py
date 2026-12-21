"""Exercise Float in a disposable Chrome profile using the local distribution."""
from pathlib import Path
from io import BytesIO
import sys

root = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(root / 'work' / 'qa'))
from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright

shots = root / 'Desk' / 'tests'
shots.mkdir(exist_ok=True)
with sync_playwright() as pl:
    browser = pl.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',
                                 headless=True, args=['--enable-webgl', '--enable-unsafe-swiftshader',
                                                     '--ignore-gpu-blocklist'])
    p = browser.new_page(viewport={'width': 1440, 'height': 900}, has_touch=True, reduced_motion='no-preference')
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    p.add_init_script("localStorage.setItem('cardroom-sound','false')")
    p.goto((root / 'outputs' / 'Cardroom' / 'Play.html').as_uri())
    p.wait_for_selector('#loading', state='hidden', timeout=60000)
    key = p.keyboard.press

    def pressed(button):
        return p.get_attribute('#' + button, 'aria-pressed') == 'true'

    def pose():
        return p.evaluate("JSON.parse(localStorage.getItem('cardroom-desk'))")

    def image(name=None, delay=850):
        p.wait_for_timeout(delay)
        data = p.screenshot()
        if name:
            (shots / (name + '.png')).write_bytes(data)
        return Image.open(BytesIO(data)).convert('RGB').crop((190, 195, 1250, 710))

    def delta(a, b):
        return sum(ImageStat.Stat(ImageChops.difference(a, b)).mean) / 3

    def drag(button):
        p.mouse.move(630, 405)
        p.mouse.down(button=button)
        p.mouse.move(835, 508, steps=8)
        p.mouse.up(button=button)

    key('ArrowRight')
    key('e')
    key('f')
    saved = pose()
    assert saved['over'] and saved['x'] > 0
    p.click('#float')
    assert pressed('float') and pressed('hover') and p.is_visible('#studioTools')
    first = image('float', 2000)
    assert delta(first, image()) > 1, 'Hover is stationary'
    key('b')
    assert not pressed('hover')
    still = image(delay=1650)
    assert delta(still, image()) < .25, 'Paused model drifted'
    key('t')
    assert pressed('turntable')
    assert delta(still, image()) > 3, 'Turntable is stationary'
    drag('left')
    assert not pressed('turntable')
    turned = image()
    assert delta(still, turned) > 3
    drag('right')
    panned = image()
    assert delta(turned, panned) > 3
    p.mouse.wheel(0, -260)
    assert delta(panned, image()) > 3
    for view in ('ports', 'edge', 'back', 'front'):
        p.click(f'[data-view={view}]')
        assert p.get_attribute(f'[data-view={view}]', 'aria-pressed') == 'true'
    face = image('float-front')
    key('q')
    assert delta(face, image()) > 3
    key('d')
    assert p.input_value('#angle') == '5'
    p.locator('#angle').press('End')
    assert p.input_value('#angle') == '180'
    key('r')
    assert p.input_value('#angle') == '0'
    default = image()
    p.locator('#angle').press('End')
    assert delta(default, image()) > 2, 'Moving the lamp had no effect'
    key('r')
    key('l')
    assert delta(default, image('float-night')) > 2
    key('s')
    assert pressed('spin')
    p.wait_for_timeout(1000)
    key('s')
    p.wait_for_timeout(900)
    assert p.evaluate("document.querySelector('#room').width") == 1440, 'Resolution did not recover'
    key('h')
    assert not p.is_visible('#hud')
    key('Escape')
    assert pressed('float') and p.is_visible('#hud')
    key('g')
    assert not pressed('float') and saved == pose()
    key('Space')
    assert p.is_visible('#views') and not p.is_visible('#studioTools')
    key('g')
    assert pressed('float')
    key('l')
    p.set_viewport_size({'width': 390, 'height': 844})
    p.wait_for_timeout(1200)
    p.screenshot(path=shots / 'float-portrait.png')
    client = p.context.new_cdp_session(p)
    def touch(kind, points):
        client.send('Input.dispatchTouchEvent', {'type': 'touch' + kind, 'touchPoints': [
            {'x': x, 'y': y, 'id': i} for i, (x, y) in enumerate(points)]})
    before = p.screenshot(clip=dict(x=0, y=235, width=390, height=350))
    touch('Start', [(160, 420), (230, 420)])
    touch('Move', [(120, 445), (290, 445)])
    touch('End', [])
    p.wait_for_timeout(1300)
    after = p.screenshot(clip=dict(x=0, y=235, width=390, height=350))
    assert delta(Image.open(BytesIO(before)), Image.open(BytesIO(after))) > 3
    p.set_viewport_size({'width': 1280, 'height': 800})
    key('Escape')
    assert saved == pose() and not pressed('float')
    key('c')
    p.fill('#query', 'voodoo2')
    p.locator('.pick').first.click()
    p.wait_for_selector('#placement')
    key('g')
    assert not pressed('float')
    key('Enter')
    key('g')
    assert pressed('float') and p.is_disabled('#spin')
    key('t')
    key('c')
    assert p.is_visible('#library') and not pressed('turntable') and not pressed('float')
    key('Escape')
    p.emulate_media(reduced_motion='reduce')
    p.reload()
    p.wait_for_selector('#loading', state='hidden', timeout=60000)
    key('g')
    assert not pressed('hover') and not pressed('turntable') and pose()['id'] == 930
    assert not errors, errors
    browser.close()
    print('FLOAT CONTROLS, LIGHT, MOTION, TOUCH AND DESK RESTORE PASSED')
