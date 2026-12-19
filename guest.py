import os,sys,json,time,stat
root='/work'
def path(p):
    x=os.path.realpath(os.path.join(root,p))
    if x!=root and not x.startswith(root+'/'): raise ValueError('Outside /work')
    return x
def regular(x):
    if not stat.S_ISREG(os.stat(x).st_mode):raise ValueError('Regular files only')
def handle(req):
    op,p,*args=req
    x=path(p)
    if op=='stats':
        mem=dict((r.split(':')[0],int(r.split()[1])) for r in open('/proc/meminfo'))
        v=os.statvfs(root)
        return [list(map(int,open('/proc/stat').readline().split()[1:9])),mem['MemTotal'],mem['MemAvailable'],v.f_blocks*v.f_bsize,v.f_bavail*v.f_bsize,round(time.monotonic())]
    if op=='list':
        files=[]
        for item in os.scandir(x):
            if item.is_symlink():continue
            files.append([item.name,item.is_dir(),item.stat().st_size])
            if len(files)>=150:break
        return sorted(files,key=lambda f:(not f[1],f[0]))
    if x==root:raise ValueError('Select a file')
    if op=='read':
        regular(x)
        if os.stat(x).st_size>16384:raise ValueError('Max 16 KiB')
        return open(x,encoding='utf8').read(16384)
    if op=='write':
        if os.path.exists(x):regular(x)
        if len(args[0].encode())>16384:raise ValueError('Max 16 KiB')
        with open(x,'w' if args[1] else 'x',encoding='utf8') as out:out.write(args[0])
    elif op=='mkdir':os.mkdir(x)
    elif op=='delete':(os.rmdir if os.path.isdir(x) else os.unlink)(x)
    elif op=='pack':
        import tarfile
        with tarfile.open(x+'.tar.gz','x:gz') as z:z.add(x,arcname=os.path.basename(x))
    elif op=='unpack':
        import tarfile
        regular(x)
        dest=x+'.out'
        with tarfile.open(x,'r:gz') as z:
            total=0; files=[]
            for m in z:
                total+=m.size
                if len(files)>=500 or total>16*1024**2 or not (m.isdir() or m.isfile()) or '..' in m.name.split('/') or m.name.startswith('/'):raise ValueError('Unsupported archive')
                files.append(m)
            os.mkdir(dest)
            z.extractall(dest,members=files,filter='data')
    else:raise ValueError('Unknown action')
for line in sys.stdin:
    i=0
    try:
        i,*req=json.loads(line)
        print(json.dumps([i,None,handle(req)]),flush=True)
    except Exception as e:print(json.dumps([i,str(e)[:200]]),flush=True)
