exec(open('testui.py').read().split(' a.screenshot')[0]+"""
 import time
 def boot():
  a.evaluate('change(0)');a.click('#start')
  for t in range(150):
   a.wait_for_timeout(1000)
   if a.evaluate('state')=='on':print('ready',t);return
  raise Exception(a.inner_text('body')[:400])
 def run(q):
  out=a.evaluate(q);print(q,str(out)[:220]);return out
 a.evaluate('change(2)');a.click('#newpy');a.wait_for_timeout(200);a.screenshot(path='editor.png')
 boot()
 a.evaluate('change(2)');a.click('#newpy');a.click('#exec')
 a.wait_for_timeout(11500)
 a.screenshot(path='python.png')
 run('monitor()');a.wait_for_timeout(4800);a.screenshot(path='stats.png')
 run('browse()');a.screenshot(path='files.png')
 run('panelVM()');a.screenshot(path='options.png')
 a.set_viewport_size({'width':820,'height':390});a.evaluate('change(0)');a.screenshot(path='wide.png')
 run('rpc("write","test.txt","Hello 你好",false)')
 a.click('#stop');a.wait_for_timeout(5500)
 run('saved');assert a.evaluate('!!saved.main')
 run('localStorage.slot=2');a.reload();boot()
 assert len(run('rpc("list")'))==1
 run('localStorage.slot=1');a.reload();boot()
 assert run('rpc("read","test.txt")')=='Hello 你好'
""")
