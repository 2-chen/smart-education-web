import {decks,types,makeApp,today,decimalMethod,blankSentence} from './model.js?v=school2'
import {btn,icon,esc,select,empty,download} from './ui.js'
import {diagnoseMagnitude} from './number-sense.js'
import {hasMathVariant} from './variants.js'

const groupID=s=>Array.from(s).map(c=>c.codePointAt(0).toString(16)).join('-')
const stages=['待订正','待巩固','已掌握']
const strategies={
 apply:['数学应用','先找出已知条件和要求的量，再列式验算。'],
 meaning:['词义辨析','先读出英文，再用自己的话说出中文意思。'],
 spell:['单词拼写','先按音节拆开，遮住原词默写，再逐个字母对照。'],
 listen:['听音辨义','先听完整个词，再说出意思，最后看文字核对。'],
 dict:['听写','听两遍，写下单词，检查容易漏掉的字母和空格。'],
 cloze:['语境填词','读空格前后的词，判断句子缺什么，再把答案放回原句。'],
 plus:['加法','对齐相同数位，从最低位开始加，留意进位。'],
 minus:['减法','对齐数位，检查退位，再用加法验算。'],
 times:['乘法','先按整数乘法计算，再检查积的数位。'],
 divide:['除法','检查除数，用商乘除数验算。'],
 recall:['诗句默写','先凭上句回想下句，再对照容易写错的字。'],
 line:['上下句衔接','先说出诗中的画面，再接下一句。'],
 flip:['知识回忆','遮住答案，说出关键词后再核对。'],
 pick:['概念辨析','先自己想答案，再比较不同选项。'],
 write:['知识表达','用一句话复述概念，再检查关键词。']
}
export function diagnosis(x){
 const answer=x.response?.trim().normalize('NFKC')
 if(!answer)return ''
 if(x.type==='math'&&x.deck==='decimal'&&/^\d*\.?\d+$/.test(answer)){
  const sense=diagnoseMagnitude(x.row[0],x.row[1],answer)
  const ratio=Number(answer)/Number(x.row[1])
  for(const factor of [10,100,1000]){
   if(Math.abs(ratio-factor)<1e-7||Math.abs(ratio-1/factor)<1e-7)
    return '小数点检查：当时的答案是正确结果的'+(ratio>1?factor+' 倍':' 1/'+factor)+'。请核对小数点移动了几位。'+(sense?' '+sense:'')
  }
  if(sense)return sense
 }
 if(x.type==='words'&&['spell','cloze','dict'].includes(x.mode)){
  const word=x.row[0].toLowerCase(),reply=answer.toLowerCase()
  if(word.includes(' ')&&!reply.includes(' '))return '这个短语由多个词组成，读一遍，找出单词之间的空格。'
  const at=Array.from(word).findIndex((c,i)=>c!==reply[i])
  if(at>=0)return '从第 '+(at+1)+' 个字符开始不同。先遮住后半部分，再逐个字母核对。'
  if(word.length<reply.length)return '检查词尾是否多写了字母。'
 }
 return ''
}
export function entries(p){
 const map=new Map()
 for(const l of p.logs){
  if(l.sample)continue
  const d=decks[l.deck]||p.decks[l.deck]
  const type=d?.type||l.subject||p.apps.find(a=>a.id===l.id)?.type
  if(!type||!types[type])continue
  const mode=l.mode==='self'?l.activity||p.apps.find(a=>a.id===l.id)?.mode||Object.keys(types[type].modes)[0]:l.mode
  if(!Object.hasOwn(types[type].modes,mode))continue
  const key=JSON.stringify([l.deck,l.row[0],l.row[1],mode])
  const item=map.get(key)
  if(l.ok){
   if(item&&!l.usedHint){
    if(item.stage===0){item.stage=1;item.first=l.day}
    else if(l.day>item.first)item.stage=2
    item.last=l.day
   }
   continue
  }
  const phrase=type==='words'&&l.row[0].includes(' ')
  const skill=d?.topic?d.name.split(' · ')[0]:l.external?l.skill:(l.deck==='decimal'?'小数':phrase?'短语':'')+strategies[mode][0]
  const tip=d?.topic?l.row[2]:l.external?(l.row[2]||'先重读原题，说清题目要求，再独立解答。'):l.deck==='decimal'?decimalMethod(l.row,true):strategies[mode][1]
  const group=d?.topic?'math-'+l.deck:l.external?'cards-paper-'+groupID(l.course+'-'+skill):type+'-'+(l.deck==='decimal'?'decimal-':phrase?'phrase-':'')+mode
  map.set(key,{...l,key,mode,type,group,skill,tip,stage:0,errors:(item?.errors||0)+1,last:l.day,available:!!d})
 }
 return Array.from(map.values()).reverse().map((x,i)=>({...x,i})).sort((a,b)=>a.stage-b.stage)
}
function topics(items){
 const result=new Map()
 for(const x of items){
  if(!result.has(x.group))result.set(x.group,{id:x.group,title:(x.course||types[x.type].subject)+' · '+x.skill,studio:x.studio,tip:x.tip,open:0,total:0})
  const g=result.get(x.group)
  if(x.stage!==2&&diagnosis(x).startsWith('小数点'))g.tip='留意小数点的位置。先估算一下结果的大小，再按步骤验算。'
  g.total++
  if(x.stage!==2)g.open++
 }
 return [...result.values()]
}
const familyTips={words:'请孩子当小老师，读一个词、说出意思，再造一句话。',math:'请孩子边算边讲，最后换一种方法验算。',poem:'你读上句，孩子接下句，再交换角色。',cards:'请孩子举一个生活中的例子来解释这个知识点。'}
const parentChoices=['已陪孩子复习','孩子能独立讲解','希望老师再讲一次']
const teacherChoices=['再练 3 题','再练 5 题','复练全部待掌握题目']
function notes(p){
 return (p.responses||[]).slice(0,6).map(r=>{
  const assigned=r.role==='teacher'
  const rows=entries(p).filter(x=>x.group===r.group&&x.stage<2&&x.available)
  return `<div class="row"><div class="grow"><b>${assigned?'老师':'家长'} · ${esc(r.title)}</b><small>${esc(r.message)} · ${esc(r.day)}${r.done?' · 已完成':''}</small></div>${assigned&&!r.done&&rows.length?btn('book-task:'+r.id,'去复练','soft'):''}</div>`
 }).join('')
}
export function book(p,tab,topic){
 const items=entries(p),groups=topics(items)
 const active=items.filter(x=>x.stage<2)
 const flagged=(p.watchFlags||[]).filter(f=>!f.resolved)
 const list=items.filter(i=>(tab==='all'||String(i.stage)===tab)&&(topic==='all'||topic===i.group))
 const top=groups.filter(g=>g.open).sort((a,b)=>b.open-a.open).slice(0,3)
 const bridge=active.length||flagged.length?`<div class="bookBridge"><small>不在书桌前？可把错题与同构变式同步到手表，或切到耳机/玩偶音响闭眼听练</small><div class="bookButtons">${btn('book-pushWatch',icon('watch',16)+'错题+变式上腕','soft')}${btn('screenlessWeak',icon('headphones',16)+'转无屏听练','soft')}</div></div>`:''
 return `<div class="title bookHead"><h1>错题本</h1><div class="bookButtons">${btn('outside',icon('plus',16)+'添加错题','soft')}${btn('book-share',icon('share-2',16)+'家校联动','soft')}${active.some(x=>x.available)?btn('book-practice','复练薄弱项','primary'):''}</div></div>
 ${flagged.length?'<section class="panel"><div class="title"><h2>'+icon('watch',18)+' 手表带回的卡壳题</h2><small>'+flagged.length+' 题待在平板深挖</small></div>'+flagged.map(f=>`<div class="row"><div class="grow"><b>${esc(f.row[0])}</b><small>${esc(f.row[1])}${f.row[2]?' · '+esc(f.row[2]):''} · ${esc(f.day)}</small></div><div class="bookButtons">${btn('flag-practice:'+f.id,'立即复练','primary')}${btn('flag-studio:'+f.id,'做成复习工具','soft')}${btn('flag-resolve:'+f.id,'已弄懂','text')}</div></div>`).join('')+(!items.length?bridge:'')+'</section>':''}
 ${p.responses?.length?'<section class="panel"><h2>家校反馈</h2>'+notes(p)+'</section>':''}
 ${items.length?`<section class="panel bookTop"><div class="title"><h2>知识点总结</h2><small>已掌握 ${items.length-active.length} / ${items.length} 项</small></div>
 ${top.map(g=>`<div class="row"><div class="grow"><b>${esc(g.title)} · ${g.open} 项</b><small>${esc(g.tip)}</small></div>${btn('book-topic:'+g.id,'查看','text')}</div>`).join('')||'<p>已掌握全部错题。</p>'}
 <small>答对一次进入巩固，另一天再独立答对进入已掌握。使用提示的答题不升级。</small>${bridge}</section>
 <div class="bookTools"><div class="tabs">${['全部',...stages].map((t,i)=>btn('book-tab:'+(i?i-1:'all'),t,tab===(i?String(i-1):'all')?'soft':'')).join('')}</div>
 <select aria-label="筛选知识点" id="topic">${select({all:'全部知识点',...Object.fromEntries(groups.map(g=>[g.id,g.title]))},topic)}</select></div>
 ${list.length?list.map(x=>`<article class="panel wrongItem"><div class="title"><small>${esc(x.course||types[x.type].subject)} · ${esc(x.skill)}　${x.day} · 错过 ${x.errors} 次</small><b>${stages[x.stage]}</b></div>
 <h2>${esc(x.mode==='cloze'?blankSentence(x.row):x.mode==='spell'?x.row[1]:x.row[0])}</h2>
 <small>${esc(x.name)} · ${x.stage?'最近订正 '+x.last:'待复练'}${x.response?'　当时的答案　'+esc(x.response):''}</small>
 ${diagnosis(x)?'<p class="diagnosis">'+esc(diagnosis(x))+'</p>':''}
 <div class="title"><details><summary>核对答案和方法</summary><p>${esc(x.row[0])}　${esc(x.row[1])}<br>${esc(x.deck==='decimal'?decimalMethod(x.row):x.row[2]||x.tip)}</p></details>
 ${x.available?'<div class="bookButtons">'+(hasMathVariant(x.row[0])?btn('book-variant:'+x.i,icon('sparkles',15)+'练变式','soft'):'')+btn('book-one:'+x.i,'再练一次','soft')+'</div>':'<small>资料已移除</small>'}</div></article>`).join(''):empty('这一组暂时没有错题。')}`:empty('练习中答错或点「暂时不会」的题，会按知识点收进这里。')}
 `
}
export function practiceApp(x){
 return makeApp(x.type,{id:x.id,deck:x.deck,name:x.skill+' · 订正',mode:x.mode,goal:1})
}
export function familyModal(p){
 return `<p>学习码 ${p.playCode} · 仅包含知识点和汇总数据。老师可安排复练，家长可反馈陪练情况。下载前请预览，文件由你决定交给谁。</p>
 <div class="bookButtons">${btn('book-preview:teacher','预览老师版','soft')}${btn('book-preview:parent','预览家长版','soft')}</div>
 <form id="reply"><label>收到反馈后导入回执<input type="file" name="receipt" accept=".json" required></label><div class="actions"><button class="primary">导入反馈</button></div></form>`
}
export function report(p,role){
 const teacher=role==='teacher',options=teacher?teacherChoices:parentChoices
 const groups=topics(entries(p)).filter(g=>g.open)
 const title=teacher?'教师复练建议':'家庭陪练单'
 if(!groups.length)return null
 const safeTitle=g=>g.id.startsWith('cards-paper-')?(g.studio?'创作室练习 ':'纸面练习 ')+(groups.indexOf(g)+1):g.title
 const overview=groups.map(g=>`<div class="row"><div class="grow"><b>${esc(safeTitle(g))}${teacher?' · '+g.open+' 项待巩固或订正':''}</b><p> ${esc(g.id.startsWith('cards-paper-')?(g.studio?'请打开创作室作品，调整参数后再试一次。':'请对照纸面练习核对原题，独立完成订正。'):teacher?g.tip:familyTips[g.id.split('-')[0]])}</p></div></div>`).join('')
 const summary=`<p>学习码 ${p.playCode} · ${today()}</p>${overview}`
 const id=crypto.getRandomValues(new Uint32Array(2)).join('-')
 const form=`<label>知识点<select name="group">${select(Object.fromEntries(groups.map((g,i)=>['topic'+i,safeTitle(g)])))}</select></label><label>${teacher?'布置复练（最多为当前待练题数）':'陪练反馈'}<select name="choice">${select({...options})}</select></label>`
 const file=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>SAIL · ${title}</title><style>body{font:16px/1.65 system-ui;max-width:580px;margin:40px auto;padding:0 20px;background:#faf6fc;color:#39253f}h1,b{color:#84347f}.row,form{padding:18px;border-radius:18px;background:white;margin:14px 0}p{margin:6px 0}button,select{display:block;padding:10px;margin:8px 0;width:100%;font:inherit;border:1px solid #eadbec;border-radius:10px}button{background:#84347f;color:white}</style>
 <h1>SAIL · ${title}</h1>${summary}<form>${form}<button>下载回执</button></form><p>将回执文件交还学生，在「错题本 → 家校联动」导入。请仅交给对应学生。</p>
 <script>document.querySelector('form').onsubmit=e=>{e.preventDefault();const value={id:'${id}',...Object.fromEntries(new FormData(e.target))};const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(value)],{type:'application/json'}));a.download='SAIL-${title}-回执.json';a.click()}</script></html>`
 const preview=summary+'<fieldset disabled>'+form+'</fieldset><div class="actions">'+btn('book-share','返回','text')+btn('book-download:'+role,'下载'+title,'primary')+'</div>'
 return {id,file,groups:groups.map(g=>g.id),title,role,preview,overview,form}
}
export function exportReport(p,r){
 p.sent??=[]
 p.sent=[{id:r.id,groups:r.groups,role:r.role},...p.sent].slice(0,50)
 download(r.file,'SAIL-'+r.title+'-'+today()+'.html','text/html;charset=utf-8')
}
export function receive(p,data){
 const sent=p.sent?.find(x=>x.id===data.id)
 if(sent&&/^topic\d+$/.test(data.group))data.group=sent.groups[+data.group.slice(5)]
 if(!sent||!sent.groups.includes(data.group)||!['0','1','2'].includes(data.choice))throw Error('请导入当前学生的有效回执。')
 if(p.responses?.some(x=>x.id===data.id))throw Error('这份回执已导入。')
 const teacher=sent.role==='teacher',group=topics(entries(p)).find(g=>g.id===data.group)
 if(!group)throw Error('原练习已清除。')
 p.responses??=[]
 p.responses.unshift({id:sent.id,group:group.id,title:group.title,day:today(),role:sent.role,message:(teacher?teacherChoices:parentChoices)[data.choice],limit:teacher?[3,5,9999][data.choice]:0})
}
