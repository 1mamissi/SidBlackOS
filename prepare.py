from pathlib import Path
import hashlib, urllib.request, subprocess, sys
Path('deps').mkdir(exist_ok=True)
for line in Path('python.sha256').read_text().splitlines():
    digest, file = line.split()
    path = Path(file)
    if not path.exists():
        urllib.request.urlretrieve('https://dl-cdn.alpinelinux.org/alpine/v3.21/main/x86/'+path.name,path)
    if hashlib.sha256(path.read_bytes()).hexdigest()!=digest:
        raise ValueError('Checksum mismatch '+file)
subprocess.run([sys.executable,'pack.py'],check=True)
