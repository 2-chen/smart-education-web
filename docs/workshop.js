import {alternatives} from './alternatives.js'
import {ageBand,bandNames,canCode,canChat,inspect,screenText,projectRisk,queue,reasons} from './guardian.js'
import {btn,esc,icon,select} from './ui.js'
import {unique,output} from './recipes.js?v=school2'
import {makeApp,record,decks,pool} from './model.js?v=school2'
import {courseApp} from './courses.js?v=launch1'
import {entries} from './mistake-book.js?v=school2'
import {mountStage} from './stage.js?v=guard1'
import {validateProject,revise} from './program.js'
import {ideas,localEdit} from './inspiration.js'
import {extractWatchDeck} from './watch-deck.js'

const last=work=>work.history.at(-1).project
const chip=(action,text,cls='soft')=>`<button type="button" class="${cls}" data-make="${action}">${text}</button>`
const initial='我可以陪你把想法做成应用。你想解决什么问题，或者创造一个怎样的世界？'
const samples=['改成夜空配色','加一个记录框','加一分钟倒计时']
const assistant=text=>({role:'assistant',text})
const empty=()=>({chat:[assistant(initial)],choices:[],mode:'tablet',project:null,memory:null,material:'',work:null})
const tile=(item,act)=>btn(act,`<span>${esc(item.icon)}</span><b>${esc(item.title)}</b>${icon('chevron-right',15)}`,'workTile')
export function creations(p){
 return p.works?.length?`<section class="projectList"><h2>我的创作</h2><div>${p.works.filter(w=>!projectRisk(last(w))).map(w=>tile(last(w),'project:'+w.id)).join('')}</div></section>`:''
}
export function sharedWorks(state,p){
 const items=(state.artworks||[]).filter(w=>!projectRisk(w.project))
 const own=items.filter(w=>w.author===p.author&&w.status!=='approved')
 const rows=items.filter(w=>w.status==='approved').map(w=>'<div class="sharedTile">'+tile(w.project,'fork:'+w.id)+(extractWatchDeck(w.project)?btn('artWatch:'+w.id,icon('watch',15)+'同步到手表','soft'):'')+(p.author===w.author?btn('withdrawArt:'+w.id,'撤回','text'):btn('reportArt:'+w.id,'举报','text'))+'</div>')
 const statuses={pending:'等待老师审核',reported:'暂时隐藏，等待复核',returned:'请修改后再提交'}
 return !rows.length&&!own.length?'':`<section class="projectList"><h2>创作室 · 共创作品</h2><div>${rows.join('')}${own.map(w=>'<div class="sharedTile">'+tile(w.project,'project:'+w.work)+'<small>'+esc(statuses[w.status]||'请重新送审')+(w.status==='returned'?' · '+esc(reasons[w.reason]||reasons.other):'')+'</small>'+btn('withdrawArt:'+w.id,'撤回','text')+'</div>').join('')}</div></section>`
}
export function makeStudio({person,state,save,speak,silence,toast,online,hold,submitShared,pushWatch}){
 let s=empty(),detach,holder,pending,serial=0
 function cleanup(){
  serial++
  pending?.abort();pending=null
  detach?.();detach=null;holder=null
 }
 function clear(){cleanup();s=empty()}
 function getWork(id){return person().works?.find(w=>w.id===id)}
 function open(id,fork=false){
  clear()
  const work=!fork&&getWork(id)
  const shared=fork?state.artworks?.find(w=>w.id===id&&w.status==='approved'):
   !work&&submitShared&&state.artworks?.find(w=>w.work===id&&w.author===person().author)
  if(shared||work){
   const risk=projectRisk(shared?shared.project:last(work))
   if(risk)return hold(risk)
   s.work=work||null;s.project=structuredClone(shared?shared.project:last(work))
   s.memory=work?.memory||null
   s.chat=[assistant(shared?'这是同学的作品副本，试着改出自己的版本吧。':'作品已打开。想改哪一部分？')]
   s.choices=samples
  }
 }
 function editLesson(a){
  clear()
  const rows=a.customRows||pool(a,person()).slice(0,5)
  const safe=v=>String(v).replace(/[|<>\r\n]/g,' ').slice(0,75)
  const lines=['page|main|练一练','hero|📖|'+safe(a.name)+'|把这组练习变成自己的应用。',...rows.map(r=>'ask|'+safe(r[0])+'|'+safe(r[1])+'|'+safe(r[2]||'换个思路，再试试。'))]
  try{
   const project=validateProject({title:a.name.slice(0,42),theme:'berry',icon:'📖',lines})
   if(projectRisk(project))return hold(projectRisk(project))
   s.project=project
   s.private=!a.customRows&&!decks[a.deck]
   s.chat=[assistant('我把这组资料做成了副本。想把它改成什么？原来的练习会保留。')]
   s.choices=['改成闯关故事','加一个记录框','给每道题加上场景']
  }catch{toast('请在创作室里重新描述想做的应用。')}
 }
 function commit(project,label){
  const risk=projectRisk(project)
  if(risk){hold(risk);return}
  const p=person()
  const work=s.work||{id:unique(),history:[]}
  if(!revise(work,project,label))return
  if(!s.work){
   p.works??=[]
   p.works.unshift(work);s.work=work
  }
  work.private=!!(s.private||work.private)
  work.memory=s.memory=s.memory?.notes?{notes:s.memory.notes}:null;s.project=last(work)
  save()
 }
 function remember(){
  if(!s.work||!s.project)return
  s.work.memory=s.memory;save()
 }
 function recordAnswer({question,right,hint,ok}){
  const p=person()
  if(!s.work||!question||!right)return
  const key=s.work.deck??=unique()
  const d=p.decks[key]??={type:'cards',name:s.project.title+' · 创作练习',rows:[]}
  const row=[question,right,hint]
  if(!d.rows.some(x=>x[0]===question&&x[1]===right))d.rows.push(row)
  record(p,makeApp('cards',{id:s.work.id,name:s.project.title,deck:key,mode:'write'}),row,ok,'write',false,
   {course:'创作室',skill:s.project.title,external:true,studio:true,at:Date.now(),device:s.mode,subject:'cards'})
  save()
 }
 function bind(){
  detach?.();detach=null
  if(!s.project||!holder?.isConnected)return
  const extra=localPractice()
  const lines=[...s.project.lines]
  const first=lines.findIndex(x=>x.startsWith('page|'))
  const next=lines.findIndex((x,i)=>i>first&&x.startsWith('page|'))
  if(extra.length>1&&lines.length<=70)lines.splice(next<0?lines.length:next,0,...extra.slice(0,72-lines.length))
  else if(s.material)toast('本页没有足够空间或没有可附加的题目。')
  const project={...s.project,lines}
  try{
   detach=mountStage(holder.querySelector('.runBox'),project,s.mode,s.memory,({kind,value})=>{
    if(kind==='hold')return hold(value)
    if(kind==='memory'){s.memory=value;remember()}
    if(kind==='answer')recordAnswer(value)
    if(kind==='speak')speak([value])
    if(kind==='read')speak(value.flatMap(line=>[line,700]))
    if(kind==='stop')silence()
   })
  }catch(e){holder.querySelector('.runBox').textContent=e.message}
 }
 function localPractice(){
  const p=person()
  if(!s.material)return []
  let rows=[]
  if(s.material==='wrong')rows=entries(p).filter(x=>x.stage<2&&x.available).slice(0,3).map(x=>x.row)
  else{
   const a=courseApp(p,s.material)
   if(a)rows=pool(a,p).slice(0,3)
  }
  if(!rows.length)return []
  const safe=v=>String(v).slice(0,80).replace(/[|={}<>@\r\n]/g,' ')
  return ['text|📚 我的练习',...rows.map(r=>'ask|'+safe(r[0])+'|'+safe(r[1])+'|再想一想，试试独立回答。')].filter(l=>!/(https?:|www\.|\d{8})/i.test(l))
 }
 function redraw(){
  if(!holder?.isConnected)return
  silence()
  const p=person(),project=s.project
  const machine=online()&&canChat(person())&&!s.work?.private&&!s.private
  const options={'':'自由创作'}
  if(p.courses.words)options.words='附上本课英语'
  if(p.courses.math)options.math='附上本课数学'
  if(entries(p).some(x=>x.stage<2&&x.available))options.wrong='附上我的错题'
  holder.innerHTML=`<div class="studioHead"><div><h1>SAIL <em>Studio</em></h1><small>${machine?'GPT-6.3 Astra · 对话创作':'本地模式 · 从范例开始创作'}</small></div>
   <div>${btn('guard',icon('lock-keyhole',15)+bandNames[ageBand(p.grade)],'text')}${chip('new',icon('plus',16)+'新建')}${chip('mine','我的作品')}${project?chip('history','历史版本')+(canChat(p)?chip('share','提交审核','primary'):''):''}</div></div>
   <div class="studioGrid">
   <section class="makerChat">
   <header><img src="art/bear.svg" alt=""><b>小帆</b><span>${pending?'正在设计…':'创作搭档'}</span></header>
   <div class="chatLog" aria-live="polite">
   ${s.chat.map(m=>`<p class="${m.role}">${esc(m.text)}</p>`).join('')}
   ${pending?'<p class="assistant waiting">正在搭建作品…</p>':s.choices.map((v,i)=>chip('idea:'+i,esc(v),'suggest')).join('')}
   </div>
   <form class="makerInput">
   <select aria-label="关联学习资料">${select(options,s.material)}</select>
   <textarea aria-label="创作想法" ${pending?'disabled':''} required maxlength="320" rows="3" placeholder="${project?'说说想改哪里…':'想做一个有机器人服务员的太空餐厅…'}">${esc(s.input||'')}</textarea>
   <div>${pending?chip('cancel','停止生成'):`<button value="guide" class="text">${machine?'聊一聊':'试试看'}</button><button value="build" class="primary">${icon('sparkles',16)} ${project?'生成新版':'直接生成'}</button>`}</div>
   <small>${machine?'创作描述和当前作品会发送给 OpenAI，请勿填写个人信息。':'本地支持打开范例、改名、换色、加笔记和计时。'}${s.material?' 个人练习只在预览时附加。':''}</small></form>
   </section>
   <section class="makerPreview">
    <div class="previewBar"><b>${esc(project?.title||'实时预览')}</b><div>${project?(canCode(p)?chip('source','代码','text'):'')+chip('pushWatch',icon('watch',15)+'同步到手表','soft')+chip('copy','存为副本','text'):''}</div></div>
    ${project?`<div class="deviceTabs">${Object.entries(output).map(([key,label])=>chip('mode:'+key,label,s.mode===key?'soft':'text')).join('')}${chip('stop','停止朗读','text')}</div>
     <div class="stage ${s.mode}"><div class="runBox"></div></div><small>${s.work?(submitShared?'草稿仅在当前页面保留 · ':'已保存在本机 · ')+s.work.history.length+' 个版本':'作品预览 · 保存后计入学习记录'}</small>`:
     `<div class="inspiration"><span>${icon('wand-sparkles',32)}</span><h2>从一个想法开始</h2><p>写下自己的点子，或拆开一个作品，看看它是怎么做的。</p><div>${ideas.map((item,i)=>chip('example:'+i,'<span>'+esc(item.icon)+'</span>'+esc(item.title),'sampleIdea '+item.theme)).join('')}</div></div>`}
   </section>
   </div><dialog class="projectModal"></dialog>`
  const log=holder.querySelector('.chatLog')
  log.scrollTop=log.scrollHeight
  const f=holder.querySelector('form')
  f.querySelector('select').onchange=e=>{s.material=e.target.value;redraw()}
  f.querySelector('textarea').oninput=e=>s.input=e.target.value
  f.onsubmit=e=>{e.preventDefault();submit(s.input,e.submitter?.value||'guide')}
  bind()
 }
 function dialog(title,body){
  const el=holder.querySelector('dialog')
  el.innerHTML=`<div class="title"><h2>${title}</h2>${chip('dismiss',icon('x'),'plain')}</div>${body}`
  el.showModal()
  return el
 }
 async function submit(text,mode){
  if(!text?.trim()||pending)return
  text=text.trim()
  const risk=screenText(text)||inspect([...s.chat.filter(m=>m.role==='user').slice(-5).map(m=>m.text),text])
  if(risk){s.input='';s.chat=s.chat.filter(m=>m.role!=='user');redraw();hold(risk);return}
  if(/https?:|www\.|@|\d{7}|[<>]|sk-[\w-]{12}/i.test(text))return toast('请用学习主题描述想法，别填链接、代码或个人信息。')
  s.chat.push({role:'user',text});s.input=''
  const token=++serial
  const machine=online()&&canChat(person())&&!s.work?.private&&!s.private
  try{
   let result
   if(machine){
    pending=new AbortController();redraw()
    const course=person().courses[s.material]?.deck
    const response=await fetch('/api/design',{method:'POST',headers:{'Content-Type':'application/json'},
     body:JSON.stringify({band:ageBand(person().grade),mode,project:s.project,course:decks[course]?course:null,messages:s.chat.slice(-10)}),
     signal:AbortSignal.any([pending.signal,AbortSignal.timeout(85000)])})
    result=await response.json()
    if(token!==serial)return
    if(result.hold){s.chat.pop();hold(result.hold);return}
    if(!response.ok)throw Error()
   }else{
    const project=localEdit(text,s.project)
    result={project,message:project?'可以在右边试用，再告诉我想改哪里。':s.project?'可以试试下面的修改，或打开代码自由编辑。':'本地模式可以从下面的范例开始。用本机 Astra 版可以自由描述新作品。',choices:s.project||project?samples:ideas.map(x=>x.title)}
   }
   if(token!==serial)return
   const issue=inspect([result.message,result.choices])||(result.project&&projectRisk(result.project))
   if(issue){s.chat.pop();hold(issue);return}
   if(result.project)commit(result.project,s.work?'对话修改':'创建作品')
   s.chat.push(assistant(result.message));s.choices=result.choices
  }catch{
   if(token!==serial)return
   s.input=text;s.chat.pop()
   s.chat.push(assistant('这次没能完成。想法已保留，可以稍后重试，或把需求分成两步。'))
  }finally{
   if(token===serial){pending=null;redraw()}
  }
 }
 async function click(e){
  const b=e.target.closest('[data-make]')
  if(!b)return
  const [cmd,arg]=b.dataset.make.split(':')
  if(cmd==='dismiss')return holder.querySelector('dialog').close()
  if(cmd==='stop')return silence()
  if(cmd==='cancel'){pending?.abort();serial++;pending=null;s.input=s.chat.pop()?.text;redraw();return}
  if(pending)return toast('可以先停止生成。')
  const p=person()
  if(['source','apply'].includes(cmd)&&!canCode(p))return
  if(['publish','share'].includes(cmd)&&!canChat(p))return
  if(cmd==='new')s=empty()
  if(cmd==='delete')return dialog('删除作品？','<p>删除这个作品及其版本、笔记和本机分享。已完成的学习记录会保留。</p>'+chip('remove','确认删除','danger'))
  if(cmd==='remove'){
   const id=s.work.id
   p.works=p.works.filter(w=>w.id!==id)
   state.artworks=state.artworks?.filter(w=>w.work!==id||w.author!==p.author)
   s=empty();save()
  }
  if(cmd==='mine'){
   return dialog('我的作品',(p.works||[]).filter(w=>!projectRisk(last(w))).map(w=>chip('open:'+w.id,esc(last(w).icon+' '+last(w).title),'person')).join('')||'<p>创作一个应用后会自动保存在这里。</p>')
  }
  if(cmd==='open'){
   const el=holder;open(arg);holder=el
  }
  if(cmd==='mode')s.mode=arg
  if(cmd==='example'){
   const material=s.material
   s=empty();s.material=material
   commit(ideas[+arg],'从范例开始')
   s.chat=[assistant('我给你留了一份可以自由改的副本。试试它，再告诉我你想加什么。')];s.choices=samples
  }
  if(cmd==='idea')return submit(s.choices[+arg],'build')
  if(cmd==='copy'){
   const project=s.project,isPrivate=s.private||s.work?.private
   s=empty();s.private=isPrivate;commit({...project,title:project.title.slice(0,36)+' 副本'},'保存副本')
   s.chat=[assistant('副本已保存。你可以继续改动。')];s.choices=samples
  }
  if(cmd==='pushWatch'){
   if(!s.project)return
   const deck=extractWatchDeck(s.project)
   if(!deck)return toast('当前作品还没有可练习的问答卡片（ask），先添加几道问答再同步到手表。')
   if(pushWatch){
    try{const msg=await pushWatch(deck);toast(msg||'已同步《'+deck.title+'》到手表！')}
    catch(err){toast(err.message)}
   }
   return
  }
  if(cmd==='history')return dialog('最近 12 个版本',s.work?(online()&&!s.private&&!s.work?.private?'<p>恢复的版本将发给 OpenAI 检查。</p>':'')+s.work.history.map((v,i)=>projectRisk(v.project)?'':chip('restore:'+i,esc('V'+(i+1)+' · '+v.project.title+' · '+v.label),'person')).reverse().join('')+chip('delete','删除作品','danger'):'<p>先保存一个副本。</p>')
  if(cmd==='restore'){
   if(!await checkChange(s.work.history[+arg].project,holder.querySelector('dialog'),b))return
   commit(s.work.history[+arg].project,'恢复 V'+(+arg+1));s.chat=[assistant('已恢复。你可以在历史版本里找回之前的作品。')];s.choices=samples
  }
  if(cmd==='source'){
   const el=dialog('作品代码',`<p>修改页面、数字和按钮动作。应用后自动保存一个版本。${online()&&!s.private&&!s.work?.private?'修改后的作品代码将发给 OpenAI 检查。':''}</p><details><summary>查看指令示例</summary><p>每行是一条指令，按顺序执行。把变量放在页面前面。</p><pre>var|n|1
page|main|我的计数器
stat|已经读了|n|页
button|再读一页|set n n+1
button|归零|set n 0
note|memo|我想记下…</pre><p>可选配色有 berry、space、sun、ocean。</p></details><textarea rows="14" spellcheck="false" aria-label="作品代码">${esc(JSON.stringify(s.project,null,2))}</textarea><small role="alert"></small><div class="actions">${chip('apply','应用修改','primary')}</div>`)
   return el
  }
  if(cmd==='apply'){
   const el=holder.querySelector('dialog')
   try{
    const project=validateProject(JSON.parse(el.querySelector('textarea').value))
    if(!await checkChange(project,el,b))return
    commit(project,'编辑代码')
   }catch(err){el.querySelector('small').textContent=err instanceof SyntaxError?'请检查括号、引号和逗号。':err.message;return}
  }
  if(cmd==='share'){
   if(s.private||s.work?.private)return toast('使用个人资料的作品仅保存在自己的空间。')
   return dialog('交给老师审核',`<p>提交《${esc(s.project.title)}》的当前版本。审核通过后，${submitShared?'配对到本班的同学':'这个浏览器里的同学'}就能试用和改编。请先和监护人一起确认，作品里没有个人信息。</p><p>对话、笔记、答题记录和附加题目留在自己的空间。重新提交会替换旧版，可在共创社区撤回。</p>${online()?'<p>提交时会将作品代码发给 OpenAI 做内容检查。</p>':''}${chip('publish','确认送审','primary')}`)
  }
  if(cmd==='publish'){
   if(s.private||s.work?.private)return
   const el=holder.querySelector('dialog')
   if(!await checkChange(s.project,el,b))return
   if(!s.work)commit(s.project,'保存副本')
   if(submitShared){
    try{await submitShared(s.work.id,s.project);el.close();toast('已交给本班老师审核。')}
    catch(err){toast(err.message)}
    return
   }
   const added=queue(state,p,s.project,s.work,unique)
   save();el.close();toast(added?'已交给老师审核。可在共创社区查看进度。':'这个版本已经提交过了。')
  }
  redraw()
 }
 async function checkChange(candidate,el,b){
   const issue=projectRisk(candidate)
   if(issue){el.close();hold(issue);return false}
   if(online()&&!s.private&&!s.work?.private){
    const version=++serial,project=s.project
    b.disabled=true;b.textContent='正在检查…'
    try{
     const response=await fetch('/api/check',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({project:candidate,band:ageBand(person().grade)}),signal:AbortSignal.timeout(16000)})
     const result=await response.json()
     if(version!==serial||!el.open||!b.isConnected||project!==s.project)return
     if(!response.ok||!result.ok){el.close();return hold(result.hold||'unavailable')}
    }catch{if(version===serial&&el.open&&b.isConnected){el.close();hold('unavailable')}return}
   }
   return true
 }
 function mount(text){
  holder=document.querySelector('#studio')
  holder.onclick=click
  redraw()
  if(text){s.input=text;redraw();holder.querySelector('textarea').focus()}
 }
 return {mount,cleanup,clear,open,editLesson,example(name){
  const item=[...ideas,...alternatives].find(x=>x.title===name)
  if(item){clear();commit(item,'从范例开始');s.chat=[assistant('这是你的「'+item.title+'」。试一试，再说说你想加什么。')];s.choices=samples}
 },refresh(){if(holder?.isConnected&&!pending)redraw()}}
}
