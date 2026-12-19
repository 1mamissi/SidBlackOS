import zipfile,struct,pathlib
p='SidBlackOS-VM-3.0.apk'
with open(p,'rb') as file,zipfile.ZipFile(p) as z:
 assert not z.testzip()
 assert z.getinfo('resources.arsc').compress_type==0
 for f in z.infolist():
  if f.filename.startswith('assets/'):assert z.read(f)==(pathlib.Path('app')/f.filename).read_bytes()
  if not f.compress_type:
   file.seek(f.header_offset+26);off=f.header_offset+30+sum(struct.unpack('<HH',file.read(4)))
   assert off%4==0
 print("APK resource alignment and assets OK")
