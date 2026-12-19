import os
from playwright.sync_api import sync_playwright
from pathlib import Path
import hashlib
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME',str(Path('../browser/chrome').resolve())),args=['--no-sandbox','--disable-gpu'])
 a=b.new_page(viewport={'width':390,'height':820},is_mobile=True,has_touch=True)
 a.set_default_timeout(4000)
 a.on('pageerror',lambda e:print('ERROR',e))
 a.on('console',lambda m:print(m.text[-200:]))
 a.goto(Path('app/assets/index.html').resolve().as_uri())
 a.screenshot(path='main.png')
 f='SidBlackOS-VM-3.0.apk'
 for i in range(6):
  a.evaluate('change(3);tool('+str(i)+')')
  if i<2:
   a.set_input_files('#pickfile',f)
   a.wait_for_timeout(700)
   print(a.inner_text('#output'))
   if i==0:a.screenshot(path='check.png')
   if i==1:assert hashlib.sha256(Path(f).read_bytes()).hexdigest() in a.inner_text('#output')
  if i in (2,3):
   a.fill('#source','{"sid":"六七"}')
   a.click('#one')
   print(a.inner_text('#output'))
   a.fill('#source',a.inner_text('#output'));a.click('#two');assert a.inner_text('#output')=='{"sid":"六七"}'
  if i==4:print(a.inner_text('#output'))
 a.click('#backtools');a.screenshot(path='kit.png')
 a.click('nav button:first-child');a.click('#start');a.wait_for_timeout(23000)
 a.evaluate("""let d=new DataTransfer();d.setData("text/plain","echo hello\\necho Hi");document.querySelector('#cmd').dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,cancelable:true}))""")
 a.click('#confirm');print(a.input_value('#code'));a.click('#exec');a.wait_for_timeout(3000)
 a.screenshot(path='tty.png')
 print(a.evaluate("()=>Array.from({length:term.buffer.active.length},(_,i)=>term.buffer.active.getLine(i).translateToString(true)).join('\\n').trim()"))
