const options={
 a1:['书页扬帆','两张书页撑起一对高低帆，书封弯成了船身。读书和航行的关系一眼就能看懂。'],
 a2:['纸船里的 S','从帆尖顺着白色折痕向下看，会读到一个 S。它有折纸的趣味，最适合放大印在封面上。'],
 a3:['翻页的 A','字母 A 的横画是一角翻起的书页。造型稳重，能把 SAIL 中的 AI 单独点出来。'],
 a4:['纸燕','左边是书页，右边是抬头的飞鸟。它传达的是孩子把想法带出课本的那一刻。'],
 b1:['丝带写成 S','沿用 SLAI 的卷边和紫红渐变，直接把丝带写成 S。字母最清楚，帆船的轮廓比较含蓄。'],
 b2:['小写的帆','小写 a 的圆环像迎风卷起的帆脚，长笔画托住整艘船。适合和学院标志并排使用。'],
 b3:['蝶页','蝴蝶的身体是一道书脊。翻开书本，左右两片书页变成了翅膀。'],
 b4:['同风','两面高低不同的帆朝同一方向鼓起，像孩子和陪伴他的人。缩小时轮廓很清楚。'],
 c1:['书页熊','把摊开的书藏进小熊的脸，呼应陪学玩偶小帆。做成织标或单色印章也能认出来。'],
 c2:['小帆的眼睛','船身上两只好奇的眼睛让帆船变成伙伴。适合玩偶音响和语音唤醒界面，也能独立做成表情。'],
 c3:['听见风','三段音量柱长成一面帆，下面一弯是船，也是微笑。适合耳机上的听练入口。'],
 c4:['听一本书','耳机罩里摊开一本书，留出一双眼睛。它直接表达了无屏听学，适合音频功能。'],
 d1:['一笔扬帆','一条紫红丝带勾出 S。上端像翻起的书页，也是一面帆，下端弯成船身。折面和配色呼应 SLAI，轮廓讲的是 SAIL 自己的故事。'],
 d2:['航道','沿帆面和船身之间的留白，能看到一条 S 形航道。船的形状最直观，小尺寸下中间的曲线会变细。'],
 d3:['把书折成帆','书脊是船底，右边的书页被风吹起。最能让人联想到课堂和教材，适合学校场景。'],
 d4:['对话折页','两片卷起来的纸互相咬合，像一问一答。轮廓紧凑，适合手表和小尺寸应用图标。']
}
const picks=['d1','d3','c2']
const $=id=>document.getElementById(id)
const url=id=>id==='d1'?'marks/sail.svg':'marks/'+id+'.webp'
const current=()=>Object.hasOwn(options,location.hash.slice(1))?location.hash.slice(1):'d1'
let filter='all'
function draw(){
 const id=current(),[name,reason]=options[id]
 $('serial').textContent=id.toUpperCase()
 $('pick').textContent=({d1:'首选 · 主标志',d3:'入选 · 教材',c2:'入选 · 陪伴'})[id]||'候选'
 $('name').textContent=name
 $('reason').textContent=reason
 for(const k of ['hero','navIcon','mini'])$(k).src=url(id)
 $('hero').alt=name
 $('stamp').style.setProperty('--mark','url("'+url(id)+'")')
 $('preview').href='../?mark='+id
 $('download').href=url(id)
 $('download').download='SAIL-'+id.toUpperCase()+'.'+(id==='d1'?'svg':'webp')
 for(const b of document.querySelectorAll('nav button'))b.setAttribute('aria-pressed',b.dataset.filter===filter)
 const ids=filter==='picks'?picks:Object.keys(options).filter(i=>filter==='all'||i[0]===filter)
 $('grid').innerHTML=ids.map(i=>`<button data-code="${i}" aria-pressed="${id===i}"><div><span>${i.toUpperCase()}</span>${picks.includes(i)?'<small>'+(i==='d1'?'首选':'入选')+'</small>':''}</div><img src="${url(i)}" alt=""><b>${options[i][0]}</b></button>`).join('')
}
function choose(id){
 history.replaceState(null,'','#'+id)
 draw()
 $('showcase').scrollIntoView({block:'nearest'})
}
$('grid').onclick=e=>{
 const b=e.target.closest('button')
 if(b)choose(b.dataset.code)
}
document.querySelector('nav').onclick=e=>{
 const next=e.target.dataset.filter
 if(!next)return
 filter=next
 if(next==='all'||next===current()[0]||next==='picks'&&picks.includes(current()))draw()
 else choose(next==='picks'?'d1':next+'1')
}
window.addEventListener('hashchange',draw)
draw()
