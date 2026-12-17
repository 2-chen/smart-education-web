"""Render the actual 410 × 502 firmware surfaces. Run after assets.py."""
import pathlib, subprocess
from PIL import Image, ImageDraw
watch=pathlib.Path(__file__).resolve().parents[1]
exe=watch/'build/preview'
exe.parent.mkdir(exist_ok=True)
subprocess.run(['g++','-std=c++17','-Wall','-O2',watch/'tests/preview.cpp','-o',exe],check=True)
frames=subprocess.check_output([exe])
w,h=410,502
size=w*h*3
assert len(frames)==9*size
out=Image.new('RGB',(3*450,3*542),'#f6eff6')
mask=Image.new('L',(w,h))
ImageDraw.Draw(mask).rounded_rectangle((0,0,w-1,h-1),93,fill=255)
for i in range(9):
    frame=Image.frombytes('RGB',(w,h),frames[i*size:(i+1)*size])
    out.paste(frame,((i%3)*450+20,(i//3)*542+20),mask)
out.save(watch/'preview.png')
