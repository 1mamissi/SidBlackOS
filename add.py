import tarfile,io
seen={'usr','usr/bin','usr/lib','lib','bin','etc'}
for apk in sorted(Path('deps').glob('*.apk')):
 with tarfile.open(fileobj=io.BytesIO(gzip.decompress(apk.read_bytes())),mode='r:',ignore_zeros=True) as archive:
  for f in archive:
   n=f.name.rstrip('/')
   if n in seen or not n.startswith(('usr/lib/','usr/bin/python','lib/')) or '/test/' in n or '/__pycache__' in n:continue
   seen.add(n)
   if f.isdir():add(n,b'',0o40755)
   elif f.issym():add(n,f.linkname.encode(),0o120777)
   elif f.isfile():add(n,archive.extractfile(f).read(),0o100000|f.mode)
add('guest.py',Path('guest.py').read_bytes())
