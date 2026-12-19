import gzip,os,base64,json,stat,hashlib
from pathlib import Path
P=Path('external-sandbox-v86/package/images/linux')
src=gzip.decompress((P/'initrd.img').read_bytes())
files={}
i=0
while i<len(src)-110:
 h=src[i:i+110];assert h[:6]==b'070701',h
 m=[int(h[j:j+8],16) for j in range(6,110,8)]
 name=src[i+110:i+109+m[11]].decode().removeprefix('./')
 i=(i+110+m[11]+3)&~3
 data=src[i:i+m[6]]
 i=(i+m[6]+3)&~3
 if name=='TRAILER!!!':break
 files[name]=(m,data)
A=Path('app/assets')
blob=bytearray()
def add(name,data=b'',mode=0o100644):
 name=name.encode()+b'\0'
 vals=[len(blob)+1,mode,0,0,1,0,len(data),0,0,0,0,len(name),0]
 blob.extend(('070701'+''.join('%08x'%v for v in vals)).encode()+name)
 blob.extend(bytes(-len(blob)%4));blob.extend(data);blob.extend(bytes(-len(blob)%4))
for folder in 'bin sbin usr usr/bin usr/sbin lib usr/lib etc root dev proc sys tmp work'.split():add(folder,b'',0o40755)
for n,(m,d) in files.items():
 if n in ('bin/busybox','bin/bash','bin/sh','etc/passwd','etc/group','etc/alpine-release','lib/ld-musl-i386.so.1','lib/libc.musl-x86.so.1') or n.startswith(('usr/lib/libncursesw.so','usr/lib/libreadline.so','etc/terminfo/','usr/share/terminfo/')):add(n,d,m[1])
exec(Path('add.py').read_text())
add('init',Path('init').read_bytes(),0o100755)
add('bin/sidrun',Path('sidrun').read_bytes(),0o100755)
add('demo.sh',b'#!/bin/bash\necho "Hello from $(hostname)"\nfor i in 1 2 3; do echo "$i squared = $((i*i))"; done\n',0o100755)
add('TRAILER!!!')
img=json.loads((P/'image.json').read_text())
with open(A/'images.js','w') as out:
 for name,d in [('core',Path('v86/package/build/v86.wasm').read_bytes()),('initrd',gzip.compress(blob,mtime=0))]+[(k,(P/v['path']).read_bytes()) for k,v in img['assets'].items() if k!='initrd']:
  if name in img['assets'] and name!='initrd':assert hashlib.sha256(d).hexdigest()==img['assets'][name]['sha256']
  out.write('rom.'+name+'=decode("'+base64.b64encode(d).decode()+'");\n')
