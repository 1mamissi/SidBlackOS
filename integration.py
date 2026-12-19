exec(open('testui.py').read().split(' a.screenshot')[0]+"""
 import time
 def boot():
  a.click('#start')
  for t in range(150):
   a.wait_for_timeout(1000)
   if a.evaluate('state')=='on':print('ready',t);return
  raise Exception(a.inner_text('body')[:400])
 def run(q):
  out=a.evaluate(q);print(q,str(out)[:220]);return out
 boot()
 run('rpc("list")')
 run('rpc("write","test.txt","Hello 你好",false)')
 run('rpc("stats")')
 run('rpc("pack","test.txt")')
 run('rpc("unpack","test.txt.tar.gz")')
 run('snapshot("backup")')
 run('saved')
 run('snapshot()')
 run('saved')
 a.reload();boot();assert run('rpc("read","test.txt")')=='Hello 你好'
 run('rpc("list")')
""")
