"""Create a standalone Windows test kit without copying environment or user files."""
from pathlib import Path
import os, hashlib, sys, zipfile
here=Path(__file__).resolve().parent
os.chdir(here.parent)
win=here/'windows'
usb=(win/'SAIL-USB.bin').read_bytes()
ota=(win/'SAIL-OTA.bin').read_bytes()
assert len(ota)>1_000_000 and usb[65536:]==ota
assert usb[:1]==ota[:1]==b'\xe9' and usb[0x8000:0x8002]==b'\xaa\x50'
assert hashlib.sha256(ota[:-32]).digest()==ota[-32:]
# Both images must contain the exact ESP-SR model and command table.
start=ota.index(b'\x02\x00\x00\x00mn6_cn\x00')
assert hashlib.sha256(ota[start:start+3693991]).hexdigest()=='9ec4628058128355fb3239081ff9fc6a12330cd5fbded97a86b3839dd94c2fbd'
assert b'xiao fan tong xue\x00' in ota
for name in ('USB','OTA'):
    f=win/f'SAIL-{name}.bin'
    assert hashlib.sha256(f.read_bytes()).hexdigest()+'  '+f.name in (win/'firmware.sha256').read_text().splitlines()
target=Path(sys.argv[1]) if len(sys.argv)>1 else here/'build/SAIL-Watch-Windows.zip'
with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED,compresslevel=8) as archive:
    def include(p):
        p=Path(p)
        archive.write(p,'SAIL-Watch/'+p.resolve().relative_to(here.parent).as_posix())
    for p in Path('docs').rglob('*'):
        if p.is_file() and not p.is_symlink() and not p.name.startswith('.'):include(p)
    for name in ['sessions.mjs','store.mjs','vendor/qrcode.mjs','vendor/LICENSE-qrcode']:
        include('tools/'+name)
    for name in ['README.md','RESEARCH.md','preview.png','LICENSE-ESP-SR','LICENSE-ES8311','LICENSE-font','vendor/esptool.js',
                 'connect.mjs','tutor.mjs','connect.html','sessions.mjs','watch.mjs','package.json',
                 'vendor/LICENSE-esptool-js','vendor/LICENSE-pako','vendor/LICENSE-atob-lite']:
        include(here/name)
    for name in ['SAIL-USB.bin','SAIL-OTA.bin','firmware.sha256','firmware.mjs','update.mjs','Start.cmd','Update.cmd']:
        include(win/name)
    for name in ('Start','Update'):
        archive.writestr('SAIL-Watch/'+name+'.cmd','@echo off\r\ncall "%~dp0watch\\windows\\'+name+'.cmd"\r\n')
    archive.writestr('SAIL-Watch/README.txt',(here/'README.md').read_text().replace('\n','\r\n').encode('utf-8-sig'))
    archive.write(here/'Preview.html','SAIL-Watch/Preview.html')
    archive.write('package.json','SAIL-Watch/package.json')
print(target)
