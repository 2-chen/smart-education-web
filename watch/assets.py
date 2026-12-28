"""Build flash-only fonts, logo, questions and English audio from the web project."""
import io, json, os, pathlib, subprocess
from PIL import Image, ImageDraw, ImageFont
import cairosvg

here = pathlib.Path(__file__).resolve().parent
os.chdir(here.parent)
src = here / 'SAIL'
data = json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
 import {cards,version,quiz,subjects} from './watch/watch.mjs'
 import {demoClass} from './docs/classdemo.js'
 import {pool} from './docs/model.js'
 const p=demoClass().people[0]
 const questions=subjects.map(([deck,mode])=>{
   const rows=pool(p.apps.find(a=>a.deck===deck&&a.mode===mode),p)
   return rows.map((_,i)=>quiz(deck,rows,i))
 })
 console.log(JSON.stringify({cards:cards(p),questions,version:version(p)}))
"""]))
text = json.dumps(data, ensure_ascii=False)
for name in ['face.h','controls.h','study.h','SAIL.ino','watch_network.h','watch_update.h','wifi_portal.h','cloud_ai.h','apps.h']:
    if (src/name).exists():
        text += (src/name).read_text()
text += pathlib.Path('docs/campus.js').read_text()+pathlib.Path('watch/watch.mjs').read_text()
chars = sorted(set(chr(i) for i in range(32,127)) | {c for c in text if ord(c)>127})
def array(out, label, values, typ='uint8_t'):
    print('static const',typ,label+'[] = {',file=out)
    for n in range(0,len(values),32):
        print(','.join(map(str,values[n:n+32]))+',',file=out)
    print('};',file=out)

with (src/'generated.h').open('w') as out:
    print('#pragma once\n#include <stdint.h>',file=out)
    print('static const char deckVersion[]="'+data['version']+'";',file=out)
    for name,rows in zip(['english','maths'],data['cards']):
        print('static const char *const '+name+'[][2]={',file=out)
        for a,b in rows:
            print('{'+json.dumps(a,ensure_ascii=False)+','+json.dumps(b,ensure_ascii=False)+'},',file=out)
        print('};',file=out)
    for name,rows in zip(['wordsQuiz','timesQuiz'],data['questions']):
        print('static const char *const '+name+'[][4]={',file=out)
        for row in rows:
            assert len(set(row[:3]))==3 and all('"' not in t and chr(92) not in t and t.isprintable() for t in row[:3])
            print('{'+','.join(json.dumps(t,ensure_ascii=False) for t in row)+'},',file=out)
        print('};',file=out)
    def artwork(name,file,w,h):
        raw=cairosvg.svg2png(url=file,output_width=w*3,output_height=h*3)
        art=Image.open(io.BytesIO(raw)).convert('RGBA').resize((w,h),Image.Resampling.LANCZOS)
        bg=Image.new('RGB',art.size,'#080911')
        bg.paste(art,mask=art.getchannel('A'))
        array(out,name,[(r>>3)<<11|(g>>2)<<5|(b>>3) for r,g,b in bg.getdata()],'uint16_t')
    artwork('sailSea','watch/sea.svg',370,192)
    artwork('subjectsArt','watch/subjects.svg',370,124)
    artwork('sailMark','docs/brand/marks/sail.svg',28,36)
    artwork('orb','watch/orb.svg',196,196)
    artwork('miniOrb','watch/orb.svg',82,82)
    # Large tabular digits use a separate atlas. Keep antialiasing in flash.
    clock=ImageFont.truetype(str(pathlib.Path(os.environ.get('NOTO','/usr/share/fonts/opentype/noto'))/'NotoSansCJK-Bold.ttc'),104,index=2)
    tiles=Image.new('L',(64*12,100))
    for i,c in enumerate('0123456789:-'):
        ImageDraw.Draw(tiles).text((64*i+32,87),c,font=clock,anchor='ms',fill=255)
    array(out,'digits',tiles.tobytes())
    # Optional model explanations use compact 1-bit glyphs for common Chinese.
    atlas=ImageFont.truetype(str(pathlib.Path(os.environ.get('NOTO','/usr/share/fonts/opentype/noto'))/'NotoSansCJK-Regular.ttc'),23,index=2)
    codes=[];bits=bytearray()
    for i in range(0x4e00,0xa000):
        try:chr(i).encode('gb2312')
        except UnicodeEncodeError:continue
        codes.append(i)
        img=Image.new('L',(24,24))
        ImageDraw.Draw(img).text((0,20),chr(i),font=atlas,anchor='ls',fill=255)
        bits.extend(img.point(lambda v:255 if v>=95 else 0,mode='1').tobytes())
    array(out,'hanCodes',codes,'uint16_t')
    print('static const char hanBits[] =',file=out)
    for i in range(0,len(bits),128):
        print('"'+''.join('\\x%02x'%b for b in bits[i:i+128])+'"',file=out)
    print(';',file=out)
    print('struct Glyph {uint32_t code,offset; int16_t x,y,w,h,advance;};',file=out)
    for size in [23,29,38,48]:
        file='NotoSansCJK-'+('Regular' if size==23 else 'Bold')+'.ttc'
        font=ImageFont.truetype(str(pathlib.Path(os.environ.get('NOTO','/usr/share/fonts/opentype/noto'))/file),size,index=2)
        pixels=bytearray()
        print('static const Glyph glyphs'+str(size)+'[] = {',file=out)
        for c in chars:
            l,t,r,b=font.getbbox(c,anchor='ls')
            tile=Image.new('L',(r-l,b-t))
            ImageDraw.Draw(tile).text((-l,-t),c,font=font,anchor='ls',fill=255)
            print('{%d,%d,%d,%d,%d,%d,%d},'%(ord(c),len(pixels),l,t,r-l,b-t,round(font.getlength(c))),file=out)
            pixels.extend(tile.tobytes())
        print('};',file=out)
        array(out,'mask'+str(size),pixels)
with (src/'generatedVoice.h').open('w') as out:
    audio=bytearray()
    offsets=[0]
    for word,_ in data['cards'][0]:
        assert word.replace(' ','').isalpha()
        audio.extend(subprocess.check_output(['ffmpeg','-v','error','-f','lavfi','-i',
          'flite=voice=slt:text='+word,'-af','volume=1.5','-ar','16000','-ac','1','-f','s16le','-']))
        offsets.append(len(audio))
    array(out,'pcmOffset',offsets,'uint32_t')
    array(out,'pcm',audio)
