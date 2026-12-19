import struct,zipfile
with zipfile.ZipFile('unsigned.apk') as src,zipfile.ZipFile('aligned.apk','w') as out:
 for f in src.infolist():
  data=src.read(f)
  f.extra=b''
  if f.filename in ('resources.arsc','classes.dex'):f.compress_type=0
  if f.compress_type==0:
   pad=(-(out.fp.tell()+30+len(f.filename.encode())))%4
   if pad:f.extra=struct.pack('<HHH',0xd935,2+(pad+2)%4,4)+bytes((pad+2)%4)
  out.writestr(f,data)
