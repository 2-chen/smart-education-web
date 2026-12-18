"""Build a self-contained clickable tour using the board's own renderer."""
from pathlib import Path
import io, wave, json, base64, subprocess, sys
from PIL import Image
watch=Path(__file__).resolve().parents[1]
exe=watch/'build/demo'
exe.parent.mkdir(exist_ok=True)
if not exe.exists() or any(f.stat().st_mtime>exe.stat().st_mtime for f in [watch/'tests/demo.cpp',*watch.glob('SAIL/*.h')]):
    subprocess.run(['g++','-std=c++17','-O1',watch/'tests/demo.cpp','-o',exe],check=True)
images=[];nodes={};audio={};roots={}
def encoded(buf):return base64.b64encode(buf.getvalue()).decode()
with subprocess.Popen([exe],stdout=subprocess.PIPE) as proc:
    for line in proc.stdout:
        tag,*args=line.decode().split()
        buf=io.BytesIO()
        if tag=='image':
            img=Image.frombytes('RGB',(410,502),proc.stdout.read(410*502*2),'raw','BGR;16')
            img.save(buf,'PNG')
            images.append(encoded(buf))
        elif tag=='node':
            nodes[int(args[0])]=json.loads(args[1])
        elif tag=='pcm':
            with wave.open(buf,'wb') as out:
                out.setparams((1,2,16000,0,'NONE','PCM'))
                out.writeframes(proc.stdout.read(int(args[1])))
            audio['audio'+args[0]]=encoded(buf)
        elif tag=='root':
            roots[int(args[0])]=list(map(int,args[1:]))
    assert proc.wait()==0
for img,alt,prefs,links,directions,previews in nodes.values():
    assert len(directions)==len(previews)==4
    assert all(-1<=i<len(links) for i in directions)
    assert all(-1<=i<len(images) for i in previews)
    assert 0<=img<len(images) and alt in nodes
    for _,_,_,_,next_id,kind in links:
        assert next_id in nodes or kind in ('resume','home','settings','safe','dialUp','dialDown','center','centerSettings','networkBack','voiceBack','backDial','overview')
        if kind.startswith('audio'):assert kind in audio
print(len(nodes),'states,',len(images),'distinct surfaces')
data=json.dumps(dict(images=images,nodes=nodes,audio=audio,roots=roots),separators=(',',':'))
target=Path(sys.argv[1]) if len(sys.argv)>1 else watch/'Preview.html'
target.write_text((watch/'tests/demo.html').read_text().replace('/*DATA*/',data))
