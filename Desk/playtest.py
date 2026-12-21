exec(open(__file__.replace('playtest.py','check.py'),encoding='utf-8-sig').read().split(' p.goto(url')[0]+"""
 p.goto(url,wait_until='load')
 def waitfor(s):p.locator(s).wait_for(state='visible')
 def press(key):p.keyboard.press(key)
 def click(sel):p.locator(sel).first.click()
 def drag(x,y,u,v,button='left'):
  p.mouse.move(x,y)
  p.mouse.down(button=button)
  p.mouse.move(u,v,steps=6)
  p.mouse.up(button=button)
  p.wait_for_timeout(550)
 def pose():return p.evaluate("JSON.parse(localStorage.getItem('cardroom-desk'))")
 def ready():p.wait_for_selector('#loading',state='hidden',timeout=40000)
 def select(q):
  press('c');waitfor('#library')
  p.fill('#query',q)
  click('.pick');waitfor('#placement')
 try:
  ready()
  press('c');waitfor('#library');assert p.input_value('#query')==''
  assert p.locator('.tile').count()==24 and p.locator('.tile').first.bounding_box()['height']>200
  click('#next');assert p.inner_text('#pages')=='2 / '+str((p.evaluate('window.inventory.length')+23)//24)
  p.select_option('#section','Partner editions')
  assert p.inner_text('#count')=='85 models'
  p.fill('#query','MSI 5090');assert p.inner_text('#count')=='1 model'
  click('.fav');click('#faves');click('.pick');waitfor('#placement')
  p.mouse.move(840,395);p.mouse.wheel(0,95);p.wait_for_timeout(500)
  snap('placement')
  p.mouse.click(840,395);waitfor('#inspect');p.wait_for_timeout(850)
  assert 'MSI' in p.inner_text('#name')
  pos1=pose();print('placed',pos1,flush=True)
  assert pos1['id']==1015
  drag(841,358,640,480)
  pos2=pose();print('moved',pos2,flush=True);assert abs(pos1['x']-pos2['x'])>.47
  drag(642,434,820,440,'right');pos3=pose();print('turned',pos3,flush=True);assert abs(pos3['yaw']-pos2['yaw'])>.7
  press('f');assert pose()['over'];p.wait_for_timeout(750)
  press('r');press('s');assert p.get_attribute('#spin','aria-pressed')=='true'
  press('s');click('#inspect');waitfor('#views');snap('msi',1450)
  drag(700,465,1120,673)
  p.mouse.wheel(0,-310);drag(630,387,716,405,'right');snap('detail',830)
  for view in ['front','back','edge','ports']:click('button[data-view='+view+']')
  snap('ports',1190)
  press('Escape');waitfor('#inspect');press('c');waitfor('#library');click('#clear');click('#closeCat')
  select('voodoo2');press('Escape');assert 'MSI' in p.inner_text('#name')
  select('voodoo2');press('Enter');waitfor('#inspect')
  assert p.locator('#spin').is_disabled() and pose()['id']==930
  press('Space');snap('vintage',1400);press('Escape')
  select('RTX 5090 Laptop');press('Enter');waitfor('#inspect');press('Space');snap('chip',1450);press('Escape')
  select('MSI 5090');press('Enter');waitfor('#inspect')
  p.reload();ready();assert 'MSI' in p.inner_text('#name') and 'active' in p.get_attribute('#star','class')
  click('#remove');waitfor('#empty');assert pose()['id']==0
  click('#getCard');click('#clear');p.fill('#query','Radeon RX 7900 XTX');click('.pick');waitfor('#placement');press('Enter');waitfor('#inspect')
  select('ASUS P5Q3 Deluxe');press('Enter');waitfor('#inspect')
  assert pose()['id']==2007 and p.locator('#spin').is_disabled()
  assert p.get_attribute('#blendLink','href').endswith('/Models/16%20Motherboards/ASUS%20P5Q3%20Deluxe%20WiFi-AP%20n.blend')
  press('Space');waitfor('#views');snap('board',1800);press('Escape')
  press('l');press('h');assert not p.locator('#hud').is_visible();press('h')
  p.set_viewport_size(dict(width=1100,height=680));press('c');snap('small')
  press('Escape');click('#guide');waitfor('#help');press('Escape')
  print('PLACEMENT AND CONTROLS PASSED',flush=True)
 except Exception:
  print(traceback.format_exc());snap('broken');raise
 finally:b.close()
 assert not errors
""")
