import {connectLive} from './live.js'
import {portals} from './portals.js'
import {accountTime,blocked,effective,typeOfDevice,schoolNotices,bulletin,deviceNames,classNames,pactChoices,timeRequestChoices,setPact,checkPactProgress,requestExtraTime} from './campus.js'
import {teacherDesk} from './teacher.js?v=sail14'
import {demoClass} from './classdemo.js?v=campus1'
import {ageBand,bandNames,canChat,inspect,screenText,event as safetyEvent,messages,decide,reasons} from './guardian.js'
import {clips,voices} from './voice-bank.js'
import {voicePanel,narrator} from './voice.js'
import {makeStudio,creations,sharedWorks} from './workshop.js?v=sail14'
import {roleLinks,roleAction} from './roles.js?v=campus1'
import {student,startSpace,welcome,firstSteps} from './start.js?v=studio1'
import {current,parseSchedule,normalize} from './bell.js?v=school2'
import {weekly,schoolDay,lockView,classBanner,timetableRow,editor,readSchedule,importForm,sample as sampleGrid} from './timetable.js?v=sail14'
import {scanForm,scan,local,mistakeForm,readPaperText,addMistakes} from './capture.js?v=guard1'
import {readFile,extract} from './importer.js?v=school2'
import {settings,darkView,audioActions,disposeRecording,recordModal} from './listen.js?v=studio1'
import {games} from './games.js?v=sail14'
import {awardPoints,touchStreak,streakState,pointsState} from './reward.js?v=school2'
import {phonicsHint} from './phonics.js'
import {magnitudeHint} from './number-sense.js'
import {generateMathVariants,buildMistakeWatchDeck,recipeToWatchDeck} from './variants.js'
import {extractWatchDeck} from './watch-deck.js'
import {book,entries,practiceApp,familyModal,report,exportReport,receive} from './mistake-book.js?v=studio1'
import {setup,commons,planet,publishForm,details,shareLink,ideas} from './commons.js?v=sail14'
import {unique,output,focusOptions,scenes,contexts,planText,recipe,createLocal,priorityRows,titleOf,snapshot,unpack} from './recipes.js?v=school2'
import {lab,bindLab,preset,resetLab,compareGraph,fromPrompt,experiment} from './lab.js?v=school2'
import {stepsOf} from './compose.js?v=school2'
import {plan,stats,reviewBody,taskForm,csv,due,advice,when} from './planner.js?v=sail14'
import {download} from './ui.js'
import {library,filterRows,showImport,inspectBody} from './library.js?v=guard1'
import {btn,ib,icon,esc,select,head,empty} from './ui.js'
import {bindShelf,startCourses,front,source,courseType,courseApp,setCourses,textbookForm,matchesCourse} from './courses.js?v=launch1'
import {mathModes,decimalMethod,sameNumber,blankSentence,reviewSchedule,periods,styles,orders,modeLabel,types,decks,today,makeApp,record,count,mistakes,nextRow,pool} from './model.js?v=school2'
const $=s=>document.querySelector(s), root=$('#app'), dialog=$('#dialog')
const params=new URLSearchParams(location.search)
const live=await connectLive()
if(live?.failed){
 // Keep invalid links on the pairing screen without loading a personal profile.
 document.title='SAIL · 请重新配对'
}else{
 startApp()
}
function startApp(){
let dark=false,bookTab='all',bookTopic='all',pendingReport
let shelfTab='all',subject='all',offset=0,canGenerate=false,generated
const shared=id=>state.shelf.find(x=>x.id===id&&!x.hidden)
const shelfView=()=>commons(state,p,shelfTab,subject,offset)
let flow=[],dayOffset=0,recordFilter='all'
let libraryTab='decks',editDeckID=null,inspectID=null
const demo=!!live||params.get('demo')==='1'
const key=demo?'sail-class-demo-v1':'zhixu-study-v1'
let visitingClass=false,leavingDemo=false
let state=live?{...live.initial,index:0,people:live.initial.people||[student()]}:null
if(!live){
 try{state=JSON.parse(localStorage.getItem(key))}catch{}
}
state??=demo?demoClass():{index:0,people:[]}
if(!state.people.length){
 const first=startSpace(state,location.hash)
 if(first<0)state.people.push(student())
}
for(const person of state.people){
 startCourses(person)
 person.playCode??=unique().slice(0,8).toUpperCase()
 // Keep the classroom pairing separate from the public recipe author.
 if(person.room&&!person.classToken){
  person.classToken=person.author
  person.author=unique()
  for(const item of [...state.shelf||[],...state.artworks||[]])if(item.author===person.classToken)item.author=person.author
 }
}
setup(state)
let companion=false,watchTab='study',focusDuration=300,remaining=300,focusEnd=0,focusInterval,pactSkippedDay=''
let p=state.people[state.index], timer, draft, original, session, device='tablet', page='home', playback, speechTimer
const save=()=>{if(live||leavingDemo)return;try{localStorage.setItem(key,JSON.stringify(state))}catch{toast('浏览器存储不可用，刷新后本次修改会丢失。')}}
function toast(s){const el=$('#toast');(dialog.open?dialog:document.body).append(el);clearTimeout(timer);el.textContent=s;el.classList.add('visible');timer=setTimeout(()=>el.classList.remove('visible'),3200)}
save()
const club=games({person:()=>p,people:()=>state.people,save,render,modal,toast,
 onRedeemPoints:live?()=>live.send({type:'redeemPoints'}).then(msg=>toast(msg||'已兑换 5 分钟益智时长！')).catch(e=>toast(e.message)):null,
 onBuyFreeze:live?()=>live.send({type:'buyFreeze'}).then(msg=>toast(msg||'已兑换 1 张护航冻结卡！')).catch(e=>toast(e.message)):null})
const get=id=>p.apps.find(a=>a.id===id)
const deck=a=>decks[a.deck]||p.decks[a.deck]
const devices={tablet:['tablet','平板'],watch:['watch','手表'],audio:['headphones','耳机'],bear:['paw-print','玩偶音响']}
const pages={home:'学习首页',studio:'创作室',apps:'我的应用',book:'错题本',games:'益智乐园',commons:'共创社区',library:'知识库',lab:'实验室',plan:'学习计划',stats:'学习记录'}
const modeName=a=>stepsOf(a).length>1?stepsOf(a).length+' 步练习':types[a.type].modes[a.mode]
const deckList=t=>Object.fromEntries(Object.entries({...decks,...p.decks}).filter(([,d])=>d.type===t).map(([k,d])=>[k,d.name]))
function modal(title,body){
 document.body.append($('#toast'))
 dialog.innerHTML=`<div class="title"><h2 id="modal-title">${title}</h2>${ib('close','x','关闭','plain')}</div>${body}`
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
const date=()=>new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'long',day:'numeric',weekday:'long'}).format(new Date()).replace('星期',' · 星期')
const greeting=()=>{const h=new Date().getHours();return h<6?'你好':h<12?'上午好':h<14?'中午好':h<18?'下午好':'晚上好'}
const mark=new URLSearchParams(location.search).get('mark')
const logo=mark&&/^[a-d][1-4]$/.test(mark)&&mark!=='d1'?'brand/marks/'+mark+'.webp':'brand/marks/sail.svg'
if(logo.endsWith('.webp')){
 const favicon=document.querySelector('link[rel=icon]')
 favicon.href=logo;favicon.type='image/webp'
}
function brand(){
 const wordmark='<span class="wordmark"><strong>S<span>AI</span><span>L</span></strong><small>by SLAI</small></span>'
 return btn('home',`<img src="${logo}" width="42" height="42" alt="">`+wordmark,
  'brand','aria-label="SAIL by SLAI · 学习首页"')
}
function networkBar(){
 if(!live)return ''
 const role={teacher:'教师端',parent:'家长端',school:'学校端',student:deviceNames[live.device]}[live.role]
 return '<div class="networkBar"><b>'+role+' · '+(connectionError?'已断开':'实时联动')+'</b><small>'+(classNames[state.classId]||'全校')+' · 虚构演示数据</small></div>'
}
function notices(){
 const note=schoolNotices(state).find(n=>!p.ack?.includes(n.id))
 const pending=p.tasks?.filter(t=>t.from&&!t.done&&t.day===today()).length
 const pr=(p.praises||[]).find(x=>!x.seen)
 const flags=(p.watchFlags||[]).filter(f=>!f.resolved)
 const st=streakState(p)
 const pact=p.pact?.day===today()?p.pact:null
 const pactBanner=pact
  ?(pact.done?'':`<div class="cpNotice"><div class="grow"><b>今日微契约进行中 · ${esc(pact.label)}</b><small>完成自己立下的小目标可获 +8 航海积分</small></div></div>`)
  :(pactSkippedDay===today()?'':`<div class="cpNotice"><div class="grow"><b>立个今日自主微契约</b><small>守约可额外获 +8 航海积分，也可直接开始学习</small></div><div class="bookButtons">${pactChoices.map((c,i)=>btn('setPact:'+i,c,'soft')).join('')}${btn('skipPact','稍后','text')}</div></div>`)
 return (pr?'<div class="cpNotice"><div class="grow"><b>'+(pr.from==='teacher'?'老师':'家长')+'点赞鼓励</b><small>'+esc(pr.text)+'</small></div>'+btn('seenPraise:'+pr.id,'开心收下','soft')+'</div>':'')+
  (st.shieldedDay===today()?'<div class="cpNotice"><div class="grow"><b>护航冻结卡已帮你保住 '+st.days+' 天连胜</b><small>今天完成任意学习即可继续远航（剩余 '+st.freezes+' 张护航卡）</small></div></div>':'')+
  (flags.length?'<div class="cpNotice"><div class="grow"><b>从手表带回 '+flags.length+' 道卡壳题</b><small>'+esc(flags.slice(0,2).map(f=>f.label).join('、'))+'</small></div>'+btn('page:book','去平板深挖','soft')+'</div>':'')+
  pactBanner+
  (note?'<div class="cpNotice"><div class="grow"><b>'+bulletin[note.topic][0]+'</b><small>'+bulletin[note.topic][1]+'</small></div>'+btn('ackNotice:'+note.id,'收到','soft')+'</div>':'')+
  (pending?'<div class="cpNotice"><div class="grow"><b>今天有 '+pending+' 项家校任务待完成</b><small>可在学习计划或手表家校动态中打卡</small></div>'+btn('page:plan','查看计划','soft')+'</div>':'')
}
function header(){
 return networkBar()+`${demo&&!live?'<div class="demoStrip"><span>五年级三班 · 虚构演示数据</span>'+btn('page:teacher',icon('graduation-cap',16)+'教师工作台','text')+btn('page:parent','家长端','text')+btn('page:school','学校端','text')+'</div>':''}<header><div class="bar">
 ${brand()}
 <nav>${live&&device!=='tablet'?'':Object.entries(pages).map(([k,v])=>btn('page:'+k,v,'',page===k&&device==='tablet'&&!session?'aria-current="page"':'')).join('')}</nav>
 <div class="devices" aria-label="设备预览">${Object.entries(devices).filter(([k])=>!live||live.device===k).map(([k,[i,v]])=>btn('device:'+k,icon(i,17)+v,'',`aria-pressed="${device===k}" title="${v}预览"`)).join('')}</div>
 ${live?'<b>'+esc(p.name)+'</b>':btn('profile',`<span class="avatar">${esc(p.name.slice(-1)||"我")}</span><span>${esc(p.name||"我的空间")}</span>${icon('chevron-down',15)}`,'profile','aria-label="切换学生或设置"')}
 </div></header>`
}
function card(a,featured=false){
 const t=types[a.type], n=count(p,a), done=n>=a.goal
 const course=featured&&matchesCourse(p,a)?p.courses[a.type]:null
 const material=deck(a)
 const useUnitTitle=material.title&&a.name.startsWith(material.title)
 const subtitle=useUnitTitle&&(!course?.unit||course.unit.endsWith(material.title))
  ?material.name.split(' · ')[0]:course?.unit||material.name
 const method=a.deck==='decimal'?'计算与验算':featured&&stepsOf(a).length===2&&(!a.target||a.target==='tablet')?planText(a):modeName(a)
 return `<article class="card ${a.type}">
 <button class="face${useUnitTitle?' unitTitle':material.title?' unitSubtitle':''}" data-act="study:${a.id}">
 <img alt="" class="art" src="art/${a.type}.svg?v=slai">
 <span class="subject" title="${esc(source(p,a))}"><span>${icon(t.icon,21)}</span><span class="subjectLabel">${t.subject} · ${esc(subtitle)}</span></span>
 <strong>${esc(a.name)}</strong>
 <span class="progressText">${done?'今日已完成':method}<i></i>${n} / ${a.goal} ${t.unit}</span>
 <span class="track"><span style="width:${Math.min(100,n/a.goal*100)}%"></span></span>
 <span class="primary">${done?'再练一组':n?'继续学习':a.target&&a.target!=='tablet'?'用'+output[a.target]+'练习':'开始学习'}${icon('arrow-right',17)}</span>
 </button>
 <div class="links">
 ${btn('alt:'+a.id,icon(a.type==='math'?'calculator':'headphones',17)+(a.type==='words'?'单词听写':a.type==='math'?'换种练法':a.type==='cards'?'听题复习':'听诗跟读'))}
 ${btn('mistakes:'+a.id,icon('book-marked',17)+(a.type==='words'?'错词本':'错题本'))}
 ${btn('edit:'+a.id,icon('sliders-horizontal',17)+'定制应用')}
 ${btn((decks[a.deck]?'share:':'adaptDeck:')+a.id,icon('share-2',16)+'分享')}
 </div></article>`
}
const prompts=['本课英语先听音再拼写','本课数学练 5 题','用耳机复习本课英语错词','做一个分数比较实验']
function gptButton(){
 return onlineAI()?'<small class="engine">GPT-6.3 Astra</small>':'<small class="engine">本地模式</small>'
}
function creator(){
 return `<section class="creator">
 <div class="title"><h2>${icon('sparkles',23)} 快捷练习</h2><div class="createTools">${btn('page:studio','进入 SAIL Studio','soft')}${gptButton()}${btn('manual',icon('settings-2',17)+'手动创建','text')}</div></div>
 <form id="prompt"><input aria-label="描述想要的学习应用" placeholder="比如，本课英语每天 5 词，先选义再例句填词" maxlength="180" required><button class="primary send" aria-label="生成应用">${icon('arrow-up',22)}</button></form>
 <small class="sendNotice">${onlineAI()?'创作要求会发送给 OpenAI。请勿填写个人信息。':'本地模式根据已有题型和资料组合练习。'}</small>
 <div class="examples"><span>试试这些</span>${prompts.map((s,i)=>btn('prompt:'+i,icon(['spell-check','calculator','headphones','chart-spline'][i],15)+s)).join('')}${btn('earth',icon('sprout',16)+'Unit 6 单词星球')}</div>
 </section>`
}
function shortcuts(){
 const weak=entries(p).filter(x=>x.available&&x.stage===0)
 const [tip,action,label]=weak.length?[esc(weak[0].skill)+'还有待订正的题。先复练，再核对方法。','page:book','去订正']:advice({...p,apps:front(p)})
 return `<div class="quickRow"><div class="panel nextStudy"><div class="tile words">${icon('lightbulb',23)}</div><div class="grow"><b>复习建议</b><small>${tip}</small></div>${btn(action,label+icon('arrow-right',16),'text')}</div>
 <div class="panel shortcutLinks">${btn('page:plan',icon('calendar-check',22)+'学习计划')}${btn('quick',icon('timer',22)+'练五题')}${btn('import',icon('file-up',22)+'导入资料')}${live?btn('page:stats',icon('chart-spline',22)+'学习记录'):btn('startFocus',icon('paw-print',22)+'安静陪学')}</div></div>`
}
function home(){
 if(!p.apps.length){
  const intro=p.welcome?welcome(p):`<div class="intro"><div><div class="date">${date()}</div><h1>${greeting()}，${esc(p.name||'同学')}</h1></div>${btn('profile',icon('user-round')+'个人空间','soft')}</div>`
  return intro+creations(p)+firstSteps(p.welcome)+(p.welcome?'':creator())+(live?'':roleLinks('home'))
 }
 let goal=0,n=0
 const featured=front(p)
 featured.forEach(a=>{goal+=a.goal;n+=Math.min(a.goal,count(p,a))})
 return `<div class="intro"><div><div class="date">${date()}</div><h1>${greeting()}，${esc(p.name||'同学')}</h1></div>
 ${btn('page:plan',`<span class="ring" style="--val:${100*n/(goal||1)}%">${icon('check',18)}</span><span>首页进度<b>${n} <small>/ ${goal} 题</small></b></span>`,'today')}</div>
 <div class="cards">${featured.map(a=>card(a,true)).join('')}${featured.length===1?`<aside class="addLesson">${icon('book-open-text',28)}<h2>还想学什么？</h2><p>可以再加一门课，也可以用自己的资料做练习。</p><div class="intakeTools">${btn('books','选择教材','soft')}${btn('import','导入资料','text')}</div></aside>`:''}</div>
 <div class="courseBar">${btn('page:schedule',icon('calendar-days',17)+'课程表'+icon('chevron-right',14),'text')}${btn('books',icon('book-open-text',17)+'我的教材'+icon('chevron-right',14),'text')}
 <small>${Object.values(p.courses).map(c=>esc(c.book||c.unit||'')).filter(Boolean).join(' · ')||'可关联课本与学习资料'}</small>
 ${btn('page:apps','全部应用'+icon('chevron-right',15),'text')}</div>
 ${creations(p)}${creator()}${shortcuts()}${live?"":roleLinks("home")}`
}
function apps(){return head('我的应用',btn('page:studio',icon('plus')+'创作应用','primary'))+creations(p)+`<div class="cards">${p.apps.map(a=>card(a)).join('')}</div>`+creator()}
function profile(){
 modal('个人空间',`${roleLinks(page)}${btn('guard',icon('lock-keyhole',16)+'创作与安全','text')}<p>每个学生的应用和学习记录分开保存在当前浏览器。</p>${state.people.map((person,i)=>btn('switch:'+i,`<span class="avatar">${esc(person.name.slice(-1)||'我')}</span>${esc(person.name||'我的空间')}${person.grade?' · '+esc(person.grade):''}${state.people.filter(x=>x.name===person.name).length>1?' · 空间 '+(i+1):''}${i===state.index?icon('check'):''}`,'person')).join('')}
 <div class="intakeTools">${btn('add',icon('plus')+'新建学习空间','text')}${btn('fresh','从零开始','text')}</div>
 <form id="prefs"><div class="fields"><label>昵称<input name="name" required maxlength="6" value="${esc(p.name)}"></label><label>年级<input name="grade" maxlength="8" placeholder="选填" value="${esc(p.grade)}"></label></div>
 <label>朗读速度<select name="pace">${select({'0.75':'慢速','1':'标准','1.2':'稍快'},String(p.pace))}</select></label>
 <div class="actions">${btn('clear','清空练习记录','danger')}<button class="primary">保存设置</button></div></form>`)
}
function edit(a,old=null,detail='',material=null){
 generated=material
 draft={...a};original=old;flow=stepsOf(a).slice()
 const t=types[a.type]
 modal(old?'定制应用':'创建学习应用',`
 ${old?btn('studioEdit:'+old.id,icon('sparkles')+'在 SAIL Studio 自由改编','soft remixStudio'):''}
 ${detail?`<p class="note">${esc(detail)}</p>`:''}
 ${old||a.parent||detail?`<form id="modify"  class="inline"><input aria-label="用一句话调整" placeholder="比如，改成耳机版，先练昨天错的" maxlength="180" required><button class="soft">${onlineAI()&&!material?'用 Astra 调整':'调整'}</button></form>${onlineAI()&&!material?'<small class="sendNotice">调整要求和练习设置会发送给 OpenAI。请勿填写个人信息。</small>':''}`:
 `<div class="tabs">${Object.entries(types).map(([k,v])=>btn('type:'+k,icon(v.icon)+v.subject,a.type===k?'soft':'')).join('')}</div>`}
 <form id="config">
 <div class="fields basics"><label>应用名称<input name="name" maxlength="${Math.max(16,a.name.length)}" required value="${esc(a.name)}"></label>
 ${material?'':`<label>学习资料<select name="deck">${select(deckList(a.type),a.deck)}</select></label>`}</div>
 ${material?materialEditor(material):''}
 <div class="fields"><label>练习方式<select name="mode">${select(a.type==='math'?mathModes(a.deck):t.modes,a.mode)}</select></label>
 <label>每天练几${t.unit}<input type="number" name="goal" min="1" max="50" required value="${a.goal}"></label></div>
 ${a.type!=='math'?'<div id="flow"></div>':''}
 <div class="fields"><label>打开方式<select name="target">${select(output,a.target||'tablet')}</select></label><label>选题偏好<select name="focus">${select(focusOptions,a.focus||'normal')}</select></label></div>
 <details class="rules"><summary>进度样式、例句和听练停顿</summary><div class="fields"><label>学习进度<select name="scene">${select(scenes,a.scene||'plain')}</select></label>
 <label>听练停顿<select name="gap">${select(Object.fromEntries(Array.from({length:11},(_,i)=>[i,i?i+' 秒':'跟随个人设置'])),String(a.gap||0))}</select></label></div>
 ${a.type==='words'?`<label>耳机与音响<select name="context">${select(contexts,a.context||'none')}</select></label>`:''}
 </details>
 <details class="rules" ${a.style&&a.style!=='standard'||a.period&&a.period!=='any'||a.order&&a.order!=='normal'?'open':''}><summary>学习时段、复习规则和显示方式</summary>
 <label class="checkbox"><input type="checkbox" name="adaptive" ${a.adaptive?'checked':''}>优先复习本应用错题</label>
 <div class="fields"><label>学习时段<select name="period">${select(periods,a.period)}</select></label>
 <label>出题顺序<select name="order">${select(orders,a.order)}</select></label>
 <label>错题间隔<input name="interval" type="number" min="1" max="10" value="${a.interval||2}"></label>
 <label>练习页面<select name="style">${select(styles,a.style)}</select></label></div></details>
 <div class="preview"></div>
 <div class="actions">${old?`${btn('delete:'+a.id,'删除','danger')}${btn('duplicate:'+a.id,'复制','text')}${old.previous?btn('undo:'+a.id,'恢复上一版','text'):''}${btn('pin:'+a.id,'置顶','text')}`:''}
 <button class="primary">${old?'保存修改':'添加到首页'}</button></div>
 </form>`)
 const form=$('#config')
 if(a.type==='math')form.elements.deck.onchange=()=>{
  form.elements.mode.innerHTML=select(mathModes(form.elements.deck.value),form.elements.mode.value)
  form.elements.mode.onchange()
 }
 form.elements.mode.onchange=()=>{
  flow=[form.elements.mode.value,...flow.slice(1).filter(m=>m!==form.elements.mode.value)]
  showPreview()
 }
 form.oninput=showPreview;showPreview()
}
function config(){
 const data=Object.fromEntries(new FormData($('#config')))
 return {...draft,...data,gap:+data.gap,steps:flow.length>1?flow.slice():[],name:data.name.trim(),interval:+data.interval,goal:+data.goal,adaptive:!!data.adaptive}
}
function showPreview(){
 const a=config(),row=generated?materialRows()[0]:pool(a,p)[0]
 const hasExamples=generated?materialRows().some(r=>r[2]):deck(a).rows?.some(r=>r[2])
 const fallback=a.type==='words'&&!hasExamples&&(stepsOf(a).includes('cloze')||a.context==='sentence')?'<small>这份词表没有例句。填词时会改为看中文拼写，听练会读单词和词义。</small>':''
 if($('#flow')){
  const modes=types[a.type].modes
  const spare=Object.entries(modes).filter(([m])=>!flow.includes(m))
  $('#flow').innerHTML=`<div class="steps">${flow.map((m,i)=>btn('removeStep:'+i,(i+1)+' · '+modes[m]+(flow.length>1?icon('x',13):''),'step',flow.length===1?'disabled':'')).join('')}</div>
  ${spare.length?`<div class="moreSteps"><small>接着练</small>${spare.map(([m,v])=>btn('addStep:'+m,'＋'+v,'text')).join('')}</div>`:''}`
 }
 $('.preview').innerHTML=`<small>${output[a.target]} · ${planText(a)}${a.scene==='earth'&&a.target==='tablet'?' · 地球植树':''}</small><b>${esc(question(a,row))}</b><span>答案　${esc(solution(a,row))}</span>${fallback}`
}
function promptToApp(s,base){
 if(screenText(s))return safetyHold(screenText(s))
 if(!base&&fromPrompt(s)){if(restricted())return toast('请在课后打开实验室。');go('tablet','lab');return}
 const subject=base?null:courseType(s,p)
 if(subject==='choose')return chooseCourse(s)
 if(subject&&!p.courses[subject])return missingCourse(subject)
 const current=subject?courseApp(p,subject):null
 let a=createLocal(s,base||current)||current
 if(current){
  a.deck=current.deck
  if(decks[a.deck]?.topic)a.mode='apply'
  if(subject==='math'&&current.mode!==a.mode&&current.name===a.name)
   a.name=(current.deck==='decimal'?'小数':'整数')+types.math.modes[a.mode]
 }
 const named=Object.entries(p.decks).find(([,d])=>s.includes(d.name))
 if(named&&!current){
  const [key,d]=named
  if(!base||base.type===d.type){
   const newApp=base||makeApp(d.type,{name:d.name.slice(0,12)+'练习'})
   a=createLocal(s.replace(d.name,''),newApp)||newApp
   a.deck=key
  }
 }
 if(!base&&!current&&!named&&/(?:unit\s*\d+|第[一二三四五六七八九十0-9]+单元)/i.test(s)&&a?.deck!=='earth'){
  modal('选择这课的资料',`<p>还没有匹配到这个单元。可以先导入本课资料，或在「我的教材」关联现有资料后，用“本课英语”或“本课数学”创作。</p><div class="actions">${btn('import','导入资料','soft')}${btn('books','我的教材','primary')}</div>`)
  return
 }
 if(!a){toast(base?'试试修改题量、题型或错题顺序':'目前可创建单词、古诗、闪卡或口算练习，请写明其中一类。');return}
 if(base&&a.target!==base.target&&a.target!=='tablet'&&a.name===base.name&&a.name!==decks[a.deck]?.title)a.name=(a.name.slice(0,10)+' · '+output[a.target]).slice(0,16)
 edit(a,base?original:null,'本地创作 · '+(base&&generated?generated.name:source(p,a))+' · 每天 '+a.goal+' '+types[a.type].unit,base&&generated?{...generated,rows:materialRows()}:null)
}
function inspectDeck(id){
 inspectID=id
 const d=deck({deck:id})
 modal(esc(d.name),inspectBody(id,d,p))
}
const question=(a,r)=>a.mode==='cloze'?blankSentence(r):({spell:r[1],listen:'听音选出词义',dict:'听音写出单词',recall:r[0]+'，____。',line:r[0]+'，'}[a.mode]||r[0])
const solution=(a,r)=>['spell','dict','cloze'].includes(a.mode)?r[0]:r[1]
const normalized=s=>s.normalize('NFKC').toLowerCase().replace(/[，。？！、.,!?\s]/g,'')
const active=()=>lessonApp||(session?(session.fix?.app||session.preview||get(session.id)):p.apps[0])
function launch(a,trial=false){
 dialog.close();companion=false;dark=false;stopFocus()
 device=live?.device||a.target||'tablet'
 history.replaceState(null,'','#'+(device==='tablet'?page:device))
 begin(a,a.mode,null,trial?Math.min(3,a.goal):null,trial)
 window.scrollTo(0,0)
}
function begin(a,mode=a.mode,queue=null,limit=null,trial=false,fix=null){
 const risk=inspect([a.name,queue,p.decks[a.deck]?.rows])
 if(risk){device='tablet';session=null;render();return safetyHold(risk)}
 silence()
 const steps=mode===a.mode&&device==='tablet'?stepsOf(a):[mode]
 const groups=limit||queue?.length||Math.max(1,a.goal-(count(p,a)%a.goal))
 const priority=queue?[]:priorityRows(p,a)
 const samples=trial?orderedRows(a,priority).slice(0,groups):null
 session={id:a.id,fix,samples,preview:trial?a:null,trees:new Set(),priority,mode,steps,queue,done:0,right:0,limit:groups*steps.length}

 next()
}
function next(){
 silence()
 if(session.done>=session.limit){
  if(session.fix?.task&&session.fix.clean){session.fix.task.done=true;save();syncStudent({type:'corrected',id:session.fix.task.id})}
  session.end=true;render();return
 }
 if(session.fix){
  const app=practiceApp(session.fix.list[session.done])
  session.fix.app=app
  session.id=app.id
  session.steps=[app.mode]
 }
 const step=session.done%session.steps.length
 session.mode=session.steps[step];session.step=step
 if(!step)session.allCorrect=true
 const a={...active(),mode:session.mode}
 const n=Math.floor(session.done/session.steps.length)
 const row=step?session.row:session.samples?.[n]||session.queue?.[n]||session.priority[n]||nextRow(p,a)
 const other=[...new Set(pool(a,p).map(r=>r[1]))].filter(s=>s!==row[1]).sort(()=>Math.random()-.5).slice(0,3)
 Object.assign(session,{row,answers:[...other,row[1]].sort(()=>Math.random()-.5),reveal:false,result:null,hint:false,usedHint:false,flagged:false})
 render()
 if(!locked&&device==='tablet'&&['dict','listen'].includes(a.mode))readQuestion()
}
function answer(value){
 if(!session||session.end||session.result!==null)return
 silence()
 const a={...active(),mode:session.mode}
 const self=typeof value==='boolean'
 const ok=self?value:a.type==='math'||session.fix?.list[session.done]?.course==='数学'&&/^\d+(\.\d+)?$/.test(session.row[1])?sameNumber(value,session.row[1]):normalized(value)===normalized(solution(a,session.row))
 session.result=ok;session.allCorrect&&=ok;session.done++;session.right+=Number(ok)
 const partial=session.step<session.steps.length-1
 if(!partial&&session.allCorrect)session.trees.add(session.row[0])
 if(!session.preview){
  if(lessonApp&&p.room?.progress){p.room.progress.total++;p.room.progress.right+=Number(ok)}
  if(session.fix&&(!ok||session.usedHint))session.fix.clean=false
  const response=!self&&!ok?String(value).slice(0,120):undefined
  const fixed=session.fix?.list[session.done-1]
  const origin=fixed?.external?{external:true,studio:fixed.studio,course:fixed.course,skill:fixed.skill}:{}
  record(p,a,session.row,ok,self?'self':a.mode,false,{...origin,at:Date.now(),device,usedHint:!!session.usedHint,partial,completedOK:session.allCorrect,activity:a.mode,subject:a.type,response})
  if(!live&&!partial){touchStreak(p);checkPactProgress(p,awardPoints);if(ok)awardPoints(p,2)}
  if(live){
   const row=['decimal','earth'].includes(a.deck)?pool(a,p).findIndex(r=>r[0]===session.row[0]&&r[1]===session.row[1]):-1
   const cidx=a.deck==='watch-custom'&&p.watchDeck?.cards?p.watchDeck.cards.findIndex(c=>c[0]===session.row[0]&&c[1]===session.row[1]):-1
   if(row>=0)syncStudent({type:'attempt',deck:a.deck,mode:a.mode,ok,hint:!!session.usedHint,row,partial,completedOK:session.allCorrect,self})
   else if(cidx>=0&&p.watchDeck?.version)syncStudent({type:'customAttempt',deckVer:p.watchDeck.version,index:cidx,ok})
   else p.logs.at(-1).localOnly=true
  }
  save()
 }
 render()
}
function finish(){
 if(lessonApp)return `<div class="finish"><h2>课堂练习完成</h2><p>答对 ${session.right} / ${session.done} 题</p>${btn('restart','再练一组','soft')}</div>`
 if(session.fix)return `<div class="finish"><h2>复练完成</h2><p>共 ${session.done} 题，答对 ${session.right} 题。
${session.fix.clean?'下次隔天再练，看看还记不记得。':'用过提示或答错的题可以再练一次。'}</p>${btn('page:book','回到错题本','primary')}</div>`
 if(session.preview)return `<div class="finish"><h2>试用结束</h2>${btn('remix:'+active().parent,'基于此创作','primary')}${btn('page:commons','回到共创社区','text')}</div>`
 return `<div class="finish">${icon('circle-check',44)}<h2>本组练习完成</h2><p>共 ${session.done} 题，答对 ${session.right} 题</p>${btn('restart','再练一组','primary')}${btn('home','回到首页','text')}</div>`
}
const grades=()=>`<div class="grades">${btn('no','再练一次','soft')}${btn('yes','记住了','primary')}</div>`
function explain(){
 const {row}=session
 const a=active()
 let tip=row[2]||''
 if(a.type==='math'&&!decks[a.deck]?.topic){
  const [x,op,y]=row[0].split(' '),z=row[1]
  tip=(a.deck==='decimal'?decimalMethod(row)+' ':'')+'验算　'+({'+':z+' − '+y+' = '+x,'−':z+' + '+y+' = '+x,'×':z+' ÷ '+y+' = '+x,'÷':z+' × '+y+' = '+x}[op])
 }else if(a.type==='words'){
  const ph=phonicsHint(row[0])
  tip=[ph,tip].filter(Boolean).join(' · ')||row[0].split('').join(' · ')
 }
 const item=!session.preview&&session.step===session.steps.length-1&&reviewSchedule(p,{...a,mode:session.mode}).find(i=>i.row[0]===row[0])
 return (tip?`<small>${esc(tip)}</small>`:'')+(item&&session.result&&session.allCorrect?`<small>安排在${when(item.due)}复习</small>`:'')
}
function feedback(){
 return `<div class="feedback"><b class="${session.result?'good':'bad'}">${session.result?'回答正确':'再记一次'}</b>
 ${esc(session.row.slice(0,2).join(' · '))}${explain()}${btn('next',(session.done>=session.limit?'查看结果':session.step+1<session.steps.length?'下一步':'下一题')+icon('arrow-right',16),'primary')}</div>`
}
const exit=()=>restricted()||live&&device!=='tablet'?'':session?.fix?btn('page:book',icon('arrow-left',17)+'返回错题本','text'):session?.preview?btn('page:commons',icon('arrow-left',17)+'结束试用 · 返回共创社区','text'):btn('home',icon('arrow-left',17)+'学习首页','text')
function study(){
 const a={...active(),mode:session.mode}
 const {row,answers,done,limit,result}=session
 const choices=['meaning','listen','line','pick'].includes(a.mode)&&answers.length>1
 const audio=['dict','listen'].includes(a.mode)
 return `<div class="practice ${a.type} ${a.style||'standard'}">${exit()}<div class="panel">
 ${a.scene==='earth'?`<div class="growth">${planet(session.trees.size)}<small>本组答对 ${session.trees.size} 项</small></div>`:''}
 ${session.end?finish():`
 <div class="title"><b>${esc(a.name)} · ${modeName(a)}</b><span>${Math.min(done+Number(result===null),limit)} / ${limit}</span></div>
 <div class="track"><span style="width:${done/limit*100}%"></span></div>
 ${session.steps.length>1?`<div class="flowPreview">${session.steps.map((m,i)=>`<span class="${i===session.step?'active':''}">${i+1}. ${types[a.type].modes[m]}</span>`).join('')}</div>`:''}
 <div class="itemTools">${session.preview?'<small>试用中 · 不计入学习记录</small>':btn('star',icon('star',17)+(isStar()?'已收藏':'收藏'),isStar()?'text chosen':'text')+btn('note',icon('notebook-pen',16)+(getNote()?'查看笔记':'记笔记'),'text')}${result===null&&a.mode!=='flip'?btn('hint',icon('lightbulb',16)+'提示','text'):''}</div>
 <div class="question"><small>${esc(a.type==='poem'&&row[2]||source(p,a))}</small><h1>${esc(question(a,row))}</h1>
 ${session.hint&&result===null?`<div class="hint">${esc(hintFor(a,row))}</div>`:''}
 ${['spell','cloze'].includes(a.mode)||a.type==='math'?'':btn('read',icon('volume-2')+(audio?'播放单词':'朗读题目'),'soft')}</div>
 ${result!==null?feedback():a.mode==='flip'?(session.reveal?`<div class="flipAnswer">${esc(row[1])}</div>${grades()}`:`<div class="grades">${btn('reveal','翻卡看答案','primary')}</div>`):choices?`<div class="answers">${answers.map((v,i)=>btn('answer:'+i,'<small>'+'ABCD'[i]+'</small>'+esc(v))).join('')}</div>`:`
 <form id="answer" class="inline"><input name="word" aria-label="答案" ${a.type==='math'?'inputmode="decimal"':''} autocomplete="off" autocapitalize="off" spellcheck="false" required placeholder="${a.type==='math'?'填写计算结果':a.type==='poem'?'写出下一句':a.type==='cards'||a.mode==='meaning'||a.mode==='listen'?'写出答案':'写出英文单词'}"><button class="primary">提交</button></form>`}
 ${result===null&&a.mode!=='flip'?btn('no','暂时不会','text skip'):''}`}
 </div></div>`
}
function itemKey(a,row){return JSON.stringify([a.deck,row[0]])}
function currentItem(){return itemKey(active(),session.row)}
function isStar(){return p.stars?.some(s=>s.key===currentItem())}
function getNote(){return p.notes?.[currentItem()]?.text||''}
function itemData(){return {key:currentItem(),id:active().id,deck:active().deck,row:session.row,day:today()}}
function hintFor(a,row){
 const solutionText=solution(a,row)
 if(a.id==='math-variants'&&row[2])return row[2]
 if(decks[a.deck]?.topic)return row[2]
 if(a.deck==='decimal'){
  const sense=magnitudeHint(row[0])
  return (sense?sense+' ':'')+decimalMethod(row,true)
 }
 if(a.type==='math'){
  const [x,op,y]=row[0].split(' ')
  return {'+':'把 '+y+' 分开，先把前面的数凑成整十。','−':'可以试试倒过来想，几加 '+y+' 等于 '+x+'？','×':'可以把 '+y+' 个 '+x+' 加起来。','÷':'想一想，'+y+' 乘几等于 '+x+'？'}[op]
 }
 if(a.type==='words'&&row[2]&&a.mode==='meaning')return phonicsHint(row[0])+' · '+row[2]
 if(a.type==='words'&&['spell','dict','cloze'].includes(a.mode))return phonicsHint(row[0])+'（共 '+row[0].length+' 个字符）'
 if(a.mode==='listen')return '单词以 '+row[0][0]+' 开头，共 '+row[0].length+' 个字母。'
 return solutionText.length<2?'答案只有一个字。':'首字是「'+solutionText[0]+'」，共 '+solutionText.length+' 个字符。'
}
function chooser(){
 if(session.fix)return '<small>错题复练 · '+esc(active().name)+'</small>'
 if(session.preview)return '<small>试用中 · '+esc(active().name)+'</small>'
 if(!p.apps.some(a=>a.id===active().id))return '<small>专项巩固 · '+esc(active().name)+'</small>'
 return `<select aria-label="切换学习应用" id="choose">${select(Object.fromEntries(p.apps.map(a=>[a.id,a.name])),active().id)}</select>`
}
function watch(){
 const clock=new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})
 const pr=(p.praises||[]).find(x=>!x.seen)
 const note=schoolNotices(state).find(n=>!p.ack?.includes(n.id))
 const task=(p.tasks||[]).find(t=>t.day===today()&&t.from&&!t.done)
 const st=streakState(p),pts=pointsState(p).total
 const inboxCount=Number(!!pr)+Number(!!note)+Number(!!task)
 let faceBody=''
 if(watchTab==='focus'){
  faceBody=`<div class="title"><span>专注计时</span><b>${clock}</b></div><strong id="clock">${focusClock()}</strong><div>${focusEnd?'专心学习中…':'完成后累加积分'}</div>${btn('focus',focusEnd?'暂停':'开始专注','primary')}`
 }else if(watchTab==='inbox'){
  faceBody=`<div class="title"><span>家校动态</span><b>${clock}</b></div><strong>${pr?esc(pr.text):task?esc(task.name.replace(/^(老师|家长) · /,'')):note?esc(bulletin[note.topic][0]):'暂无新消息'}</strong><div>${pr?(pr.from==='teacher'?'老师':'家长')+'点赞鼓励':task?'今日家校任务':note?'校园通知':'连航 '+st.days+' 天 · '+pts+' 分'}</div>${pr?btn('seenPraise:'+pr.id,'开心收下','primary'):task?btn('toggleTask:'+task.id,'标记完成','primary'):note?btn('ackNotice:'+note.id,'确认收到','primary'):btn('watchTab:study','去练题','soft')}`
 }else if(!session){
  faceBody=`<div class="title"><span>腕上准备</span><b>${clock}</b></div><strong>${p.watchDeck?.cards?.length?esc(p.watchDeck.title):'选好教材即可练'}</strong><div>${p.watchDeck?.cards?.length?'共 '+p.watchDeck.cards.length+' 张微卡':'或切换到专注与动态'}</div>${p.watchDeck?.cards?.length?btn('watchCustom','开始练习','primary'):btn('books','选择教材','primary')}`
 }else{
  const a=active(),{row,reveal,done,limit,result,end}=session
  const q=a.type==='words'&&session.mode==='spell'?row[1]:row[0]
  const reply=q===row[1]?row[0]:row[1]
  faceBody=end?`<div class="finish"><h2>本轮完成</h2><p>答对 ${session.right} / ${session.done} 题</p>${btn('watchTeach',session.taught?'已打卡 ✓':'讲给家人听 · 我讲完啦',session.taught?'soft':'primary',session.taught?'disabled':'')}${btn('restart','再练一组','soft')}</div>`:`
  <div class="title"><span>${done} / ${limit}</span><b>${clock}</b></div>
  <strong>${esc(q)}</strong>
  ${reveal||result!==null?`<div>${esc(reply)}</div>`:ib('read','volume-2','朗读')}
  ${result!==null?btn('next',result?'正确 · 继续':'待复习 · 继续','primary'):reveal?grades():btn('reveal','查看答案','primary')}`
 }
 return `<div class="remote">${exit()}<div class="instrument">
 <div class="strap"><div class="watch"><div class="watchFace">${faceBody}</div></div></div>
 </div><div class="deviceInfo"><div class="date">${icon('watch')} 手表联动工作台 · 连航 ${st.days} 天 · 积分 ${pts}</div>
 <div class="tabs companion">${btn('watchTab:study','腕上复习',watchTab==='study'?'soft':'')}${btn('watchTab:focus','腕上专注',watchTab==='focus'?'soft':'')}${btn('watchTab:inbox','家校动态'+(inboxCount?' ('+inboxCount+')':''),watchTab==='inbox'?'soft':'')}</div>
 ${watchTab==='focus'?quiet():watchTab==='inbox'?`<h1>家校与班级动态</h1>
 ${pr?`<div class="cpNotice"><div class="grow"><b>${pr.from==='teacher'?'老师':'家长'}点赞</b><small>${esc(pr.text)}</small></div>${btn('seenPraise:'+pr.id,'收下','soft')}</div>`:''}
 ${task?`<div class="cpNotice"><div class="grow"><b>${esc(task.name)}</b><small>今日家校任务</small></div>${btn('toggleTask:'+task.id,'标记完成','soft')}</div>`:''}
 ${note?`<div class="cpNotice"><div class="grow"><b>${bulletin[note.topic][0]}</b><small>${bulletin[note.topic][1]}</small></div>${btn('ackNotice:'+note.id,'确认收到','soft')}</div>`:''}
 ${!inboxCount?'<p>老师任务、校园通知和家长点赞会实时同步到这里。</p>':''}`:
 `<h1>抬腕复习</h1><p>想好答案再翻卡。${session?.preview?'试用不计入进度。':'自评结果计入今日进度，卡壳可一键留到平板。'}</p>
 ${session?chooser():'<small>当前尚未选择常规教材，可直接打开下方手表小工具或专注计时。</small>'}
 <div class="actions">${session&&!session.end&&!session.preview?btn('watchFlag',icon('book-marked',16)+(session.flagged?'已留到平板 ✓':'留到平板深挖'),'soft',session.flagged?'disabled':''):''}${session&&active()?.id==='watch-custom'&&p.apps.length?btn('watchRegular',icon('book-open',16)+'切回课本练习','soft'):p.watchDeck?.cards?.length?btn('watchCustom',icon('sparkles',16)+(p.watchDeck.fromTeacher?'老师推题：':'我的小工具：')+esc(p.watchDeck.title),'soft'):''}${!live?btn('screenlessWeak',icon('headphones',16)+'转无屏听练','text'):''}${live?'':btn('device:tablet','在平板上继续'+icon('arrow-right',17),'text')}</div>`}
 </div></div>`
}
const reader=narrator(()=>p,toast,()=>{
 clearTimeout(speechTimer);playback=null
 if(device==='bear'||device==='audio')render()
})
function silence(){clearTimeout(speechTimer);playback=null;reader.stop()}
function speak(lines,onEnd,choice){
 const code=inspect(lines)
 if(code)return safetyHold(code)
 reader.speak(lines,onEnd,choice)
}
function safetyHold(code){
 if(!Object.hasOwn(messages,code))code='review'
 silence();stopFocus();disposeRecording()
 safetyEvent(demo?state:p,code);save()
 if(code!=='help')syncStudent({type:'hold',category:code})
 const [title,body,idea]=messages[code]
 if(device==='bear'||device==='audio')render()
 modal(title,`<div class="safeCopy"><span>${icon('lock-keyhole',16)} 小帆 · AI 学习助手</span><p>${esc(body)}</p></div>
 ${code==='help'?'<p>这里不会自动通知家长或老师。你可以把这段话给身边信任的大人看。</p>':''}
 <div class="actions">${btn('close',idea?'重新描述':'知道了','soft')}${idea&&!restricted()?btn('safeIdea:'+idea,'试试'+idea,'primary'):''}</div>`)
}
function safetyInfo(){
 modal('创作与安全',`<div class="safeCopy"><span>${icon('lock-keyhole',16)} ${bandNames[ageBand(p.grade)]} · ${onlineAI()?'本地规则与联网审核':'本地规则保护'}</span><p>我是 AI 小帆。写下想做的事就好，请用虚构的名字和地点。任何时候你都可以停下来。</p></div>
 <p>作品只能使用学习工具。送审后老师可以查看作品内容，审核通过才会出现在共创社区。遇到让你不舒服的作品，可以举报并隐藏。</p>
 <small>这里是原型体验。请用虚构资料，和老师或家长一起使用。</small>
 <div class="actions">${btn('helpNow','我需要帮助','soft')}${btn('close','知道了','primary')}</div>`)
}
function onlineAI(){return canGenerate&&canChat(p)}
async function pushWatchDeckData(deckData){
 if(live)return live.send({type:'pushWatchDeck',title:deckData.title,cards:deckData.cards})
 p.watchDeck={...deckData,updatedAt:Date.now()};save()
 return '已同步《'+deckData.title+'》（'+deckData.cards.length+' 张卡）到本地手表预览。'
}
function startScreenlessWeak(){
 const targetDev=live?.device?(['audio','bear'].includes(live.device)?live.device:null):!blocked(state,p,'bear')?'bear':!blocked(state,p,'audio')?'audio':null
 if(!targetDev)return toast(live?'请在已配对的小帆玩偶音响或耳机端打开无屏听练。':'今日听练时间也已用完或设备已暂停，先好好休息吧！')
 const rows=[],deckIds=new Set()
 for(const f of (p.watchFlags||[]).filter(x=>!x.resolved&&Array.isArray(x.row)&&x.row[0]&&x.row[1])){
  if(!rows.some(r=>r[0]===f.row[0])){rows.push(f.row.slice(0,3));if(f.deck)deckIds.add(f.deck)}
 }
 for(const x of entries(p).filter(item=>item.stage<2&&Array.isArray(item.row)&&item.row[0]&&item.row[1])){
  if(rows.length>=8)break
  if(!rows.some(r=>r[0]===x.row[0])){rows.push(x.row.slice(0,3));if(x.deck)deckIds.add(x.deck)}
 }
 dialog.close();companion=false;dark=false;stopFocus()
 device=targetDev
 history.replaceState(null,'','#'+device)
 if(!rows.length){
  const fallback=p.apps.find(x=>x.type==='words')||p.apps[0]
  if(!fallback){companion=device==='bear';render();return}
  begin({...fallback,focus:'weak',target:device})
  toast('已切到'+devices[device][1]+'无屏听练！')
  return
 }
 const singleDeck=deckIds.size===1?[...deckIds][0]:null
 if(singleDeck&&decks[singleDeck]?.type==='words'){
  const wordApp=makeApp('words',{id:'weak-listen',name:'薄弱词无屏听练',deck:singleDeck,mode:'meaning',context:'sentence',target:device,goal:rows.length})
  begin(wordApp,'meaning',rows,rows.length)
 }else{
  p.decks['weak-listen']={type:'cards',name:'薄弱项无屏听练',rows}
  const cardApp=makeApp('cards',{id:'weak-listen',name:'薄弱项无屏听练',deck:'weak-listen',mode:'flip',target:device,goal:rows.length})
  begin(cardApp,'flip',rows,rows.length)
 }
 window.scrollTo(0,0)
 toast('已转入'+devices[device][1]+'无屏听练（共 '+rows.length+' 题，不占屏幕时间）')
}
const studio=makeStudio({person:()=>p,state,save,speak,silence,toast,online:onlineAI,hold:safetyHold,
 submitShared:live?(work,project)=>live.send({type:'submit',work,project}):null,
 pushWatch:pushWatchDeckData})
function readQuestion(){silence();speak([device==='watch'&&session.mode==='spell'?session.row[1]:session.row[0]])}
function skip(delta){
 silence()
 if(session.end)return
 if(session.result!==null){next();return}
 if(session.step>0||session.fix){toast('当前在专项练习中，请先完成本题');return}
 const a={...active(),mode:session.mode},rows=audioRows(a)
 const i=rows.findIndex(r=>r[0]===session.row[0])
 session.row=rows[(i+delta+rows.length)%rows.length]
 session.answers=[session.row[1],...rows.filter(r=>r[1]!==session.row[1]).slice(0,3).map(r=>r[1])].sort(()=>Math.random()-.5)
 session.reveal=false;render()
}
function orderedRows(a,priority){
 const seen=new Set(priority.map(r=>r[0]))
 return [...priority,...pool(a,p).filter(r=>!seen.has(r[0]))]
}
function audioRows(a){
 return session.samples||session.queue||orderedRows(a,session.priority)
}
function audioLimit(){
 return Math.min(p.audio?.total||5,session.queue?.length||active().goal,audioRows(active()).length)
}
function play(intro=false,round=0){
 if(session.end)return
 if(session.result!==null){next();if(session.end)return}
 if(playback){silence();render();return}
 const bear=device==='bear',r=session.row
 const lines=bear&&intro?[clips[active().type],300]:[]
 for(let i=1;i<(p.audio?.repeat||1);i++)lines.push(r[0],700)
 lines.push(r[0],active().gap?active().gap*1000:p.audio?.gap?p.audio.gap*1000:bear?3500:2300,r[1])
 if(active().context==='sentence'&&active().type==='words'&&r[2])lines.push(500,r[2])
 if(bear&&active().type==='words')lines.push(500,r[0])
 session.reveal=false;playback=true;render()
 speak(lines,()=>{
  session.reveal=true
  if(!session.preview){
   p.listens??=[];p.listens.push({day:today(),deck:active().deck,device})
   p.listens=p.listens.slice(-3000);save();if(!lesson&&['earth','decimal'].includes(active().deck))syncStudent({type:'listen',deck:active().deck})
  }
  render()
  speechTimer=setTimeout(()=>{
   playback=false
   const maxRows=audioRows({...active(),mode:session.mode}).length
   if(round+1>=audioLimit()||session.fix||session.step>0||round+1>=maxRows){render();toast('跟读结束，可以回到平板做题。');return}
   skip(1);play(false,round+1)
  },1800)
 })
}
function focusClock(){
 const sec=focusEnd?Math.max(0,Math.ceil((focusEnd-Date.now())/1000)):remaining
 return String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')
}
function stopFocus(){
 clearInterval(focusInterval)
 if(focusEnd)remaining=Math.max(0,Math.ceil((focusEnd-Date.now())/1000))
 focusEnd=0
}
function focus(){
 if(focusEnd){stopFocus();silence();render();return}
 if(!remaining)remaining=focusDuration
 silence()
 if(remaining===focusDuration)speak([clips.start])
 focusEnd=Date.now()+remaining*1000
 focusInterval=setInterval(()=>{
  if(Date.now()>=focusEnd){
   p.focus??=[];p.focus.push({day:today(),minutes:focusDuration/60,device});if(!live){touchStreak(p);checkPactProgress(p,awardPoints);awardPoints(p,focusDuration/30)}save();syncStudent({type:'focus',minutes:focusDuration/60});stopFocus();render();silence();speak([clips.finish])
  }else if($('#clock'))$('#clock').textContent=focusClock()
 },250)
 render()
}
function quiet(){
 return `<h1>小帆陪你学</h1><p>选一段时间专心学习。小帆会在开始和结束时提醒你。</p>
 <div class="tabs">${[5,10,15].map(m=>btn('minutes:'+m,m+' 分钟',focusDuration===m*60?'soft':'')).join('')}</div>
 <strong id="clock">${focusClock()}</strong>
 <div class="grades">${btn('focus',icon(focusEnd?'pause':'play')+(focusEnd?'暂停':remaining===focusDuration?'开始陪学':remaining?'继续':'再来一次'),'primary')}${btn('resetFocus','重置','text')}</div><div class="listenActions">${btn('dark',icon('moon',16)+'黑屏陪学','text')}</div>`
}
function listening(){
 const bear=device==='bear'
 const a=active(),{row,reveal,end,result}=session||{}
 const quietMode=bear&&companion,playing=quietMode?focusEnd:playback
 if(dark&&!end)return darkView(playing,quietMode,focusClock())
 const toggle=playing?'pause':'play',label=playing?'暂停':'播放'
 const player=bear?`<div class="toy ${playback?'talking':''}"><img src="art/bear.svg?v=slai" alt="系着紫红色围巾的玩偶音响小帆">${ib(quietMode?'focus':'play',toggle,'按小帆的肚子'+label,'belly')}</div>`:
 `<div class="sound ${playback?'playing':''}">${icon('headphones',92)}<div class="wave">${Array.from({length:39},(_,i)=>`<i style="height:${9+Math.abs(Math.sin(i*1.63)*Math.cos(i*.33))*45}px;animation-delay:-${i*.08}s"></i>`).join('')}</div></div>`
 return `<div class="remote">${exit()}<div class="instrument">${player}</div>
 <div class="deviceInfo"><div class="date">${icon(bear?'paw-print':'headphones')}${bear?'玩偶音响':'耳机'}预览</div>
 <div class="voiceSwitch">${btn('voicePick',icon('volume-2',16)+esc(voices[p.voice||'marin'])+' · 换声音','soft')}${p.voice==='system'?'':'<small>AI 配音</small>'}</div>
 ${bear?`<div class="tabs companion">${btn('follow','语音跟读',companion?'':'soft')}${btn('quiet','安静陪学',companion?'soft':'')}</div>`:''}
 ${quietMode?quiet():end?finish():`<h1>${bear?'小帆陪你学':'随身听练'}</h1>
 <p>${bear?'按一下小帆的肚子，听一听，再跟着说。':'先听题目，想好答案后再核对。'}每次最多 ${audioLimit()} 题。${session.priority.length?'优先听自己的 '+session.priority.length+' 道错题。':a.focus==='yesterday'?'昨天没有待复习的错题，先听新题。':''}</p>
 ${chooser()}<div class="caption" aria-live="polite">${p.audio?.blind&&!reveal&&result===null?'听一听':esc(row[0])} <small>${reveal||result!==null?esc(row[1]):playback?'留点时间，自己试试':'准备跟读'}</small></div>
 <div class="transport">${ib('prev','skip-back','上一题')}${ib('play',toggle,label,'primary')}${ib('forward','skip-forward','下一题')}${ib('replay','rotate-ccw','重新听本题')}</div>
 ${reveal&&result===null&&!session.preview?'<div class="grades">'+btn('listenAgain','还没记住','soft')+btn('listenGot','记住了','soft')+'</div>':''}
 ${audioActions()}${live?'':btn('device:tablet','在平板上答题'+icon('arrow-right',17),'text')}</div>`}</div>`
}
let lesson=null,lessonApp=null,weekOffset=0,lastSync=0,syncing=false
function restricted(){return lesson&&lesson.mode!=='all'}
function refreshLesson(force=false){
 if(connectionError||isAdult()&&!visitingClass||live&&live.role!=='student')return false
 const now=Date.now()
 const own=live?null:current(schoolDay(p))
 const classroom=(live||demo&&visitingClass)?state.classTry:p.room?.live
 const stale=!!p.room&&now-lastSync>5000
 if(visitingClass&&(!classroom||classroom.until<=now))visitingClass=false
 const next=classroom?.until>now?{...classroom}:own?{...own,deadline:own.until,mode:'closed'}:null
 if(next&&(next.deadline<=now||stale)){
  next.mode='closed';next.deadline=next.until;next.revision=''
 }
 if(live&&live.device!=='tablet'&&next)next.mode='closed'
 if(next)next.stale=stale
 const key=x=>[x?.subject,x?.mode,x?.revision,x?.deadline,x?.stale].join('|')
 if(!force&&key(next)===key(lesson))return false
 lesson=next
 teacher.lock()
 lessonApp=null
 silence();stopFocus();disposeRecording();club.exit();dialog.close()
 companion=false;dark=false;session=null;device=live?.device||'tablet';page='home'
 history.replaceState(null,'','#home')
 if(['english','math','dict'].includes(lesson?.mode)){
  const math=lesson.mode==='math'
  lessonApp=courseApp(p,math?'math':'words')
  if(!lessonApp){render();return true}
  if(!math){lessonApp.mode=lesson.mode==='dict'?'dict':'meaning';lessonApp.steps=[]}
  lessonApp.id='lesson-'+lessonApp.deck+'-'+lessonApp.mode
  lessonApp.name='课堂 · '+lessonApp.name
  if(p.room&&p.room.progress?.id!==lesson.revision)p.room.progress={id:lesson.revision,total:0,right:0}
  begin(lessonApp,lessonApp.mode,null,5)
 }else if(live&&!lesson&&device!=='tablet'&&p.apps.length)begin(p.apps[0])
 else render()
 window.scrollTo(0,0)
 return true
}
async function syncRoom(join=''){
 if(demo&&join)return toast('演示班使用虚构数据。请退出演示后再配对课堂。')
 if(!local||(!join&&!p.room)||syncing&&!join)return
 const owner=p,room=p.room
 syncing=true
 try{
  const id=join||room.id
  p.classToken??=unique()
  const res=await fetch('/api/class',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({id,join:!!join,code:p.playCode,token:p.classToken,progress:join?null:room.progress}),signal:AbortSignal.timeout(3500)})
  const data=await res.json()
  if(owner!==p||room!==p.room)return
  if(!res.ok){
   if(!join&&res.status===400){delete p.room;save();refreshLesson(true)}
   throw Error(data.error||'暂时无法连接课堂')
  }
  const before=JSON.stringify([room?.schedule,room?.live,room?.name])
  p.room={id,name:data.name,schedule:data.schedule,live:data.live,progress:join?null:room.progress}
  lastSync=Date.now()
  const changed=before!==JSON.stringify([data.schedule,data.live,data.name])
  if(changed||join)save()
  if(join)dialog.close()
  if(!refreshLesson()&&(join||changed&&page==='schedule'))render()
  if(join)toast('已加入 '+data.name)
 }catch(e){if(join&&p===owner)toast(e.message||'连接失败，请重试。')}
 finally{syncing=false}
}
function joinForm(){
 modal('班级设置',p.room?`<p>已加入 ${esc(p.room.name)} · 学习码 ${esc(p.playCode)}</p><p>由老师同步课表和开放课堂活动。请联系老师从名单中移除。</p>${btn('close','知道了','primary')}`:
 `<form id="pair"><p>请向老师索取班级码。加入后，本机课堂服务会向老师提供学习码、在线状态和课堂答题统计。</p>
 <label>班级码<input name="code" required maxlength="10" autocomplete="off" placeholder="10 位班级码"></label><div class="actions"><button class="primary">加入班级</button></div></form>`)
}
function lessonSubject(){
 return lesson?.mode==='math'?'math':['dict','english'].includes(lesson?.mode)?'words':''
}
function openBooks(){
 const only=lessonSubject()
 modal('我的教材',textbookForm(p,onlineAI()&&!only,only))
 bindShelf($('#books'))
}
function scannedBook(result){
 const rows=(result.words||[]).slice(0,30).map(x=>[x.question,x.answer,x.example])
 const book=result.book||''
 modal('核对教材',`<form id="bookScan">
 <label>学科<select name="type">${select({words:'英语',math:'数学'},book.includes('数学')?'math':'words')}</select></label>
 <label>教材版本与册次<input maxlength="30" name="label" value="${esc(book.slice(0,30))}"></label>
 <label>当前单元<input maxlength="96" name="unit" list="knownUnits"><datalist id="knownUnits">${(result.units||[]).map(u=>'<option value="'+esc(u)+'"></option>').join('')}</datalist></label>
 <p>${esc(result.units.join(' · '))}</p>
 ${rows.length?materialEditor({rows}):'<p>识别到的书名和单元将填入教材设置，请另选配套资料。</p>'}
 <div class="actions"><button class="primary">确认并选择练习资料</button></div></form>`)
}
function scheduleEditor(rows=p.schedule?.rows||[],first=p.schedule?.first){
 modal('核对课程表',editor(rows,first))
}
async function ingest(f,data){
 try{
  if(f.id==='scan'){
   const kind=f.dataset.kind
   f.querySelector('.primary').disabled=true;f.querySelector('small').textContent='Astra 正在识别，请稍候…'
   const result=await scan(f,ageBand(p.grade))
   if(!result||!f.isConnected||!dialog.open)return
   if(result.hold||inspect(result))return safetyHold(result.hold||inspect(result))
   if(kind==='textbook')return scannedBook(result)
   if(!result.rows?.length)throw Error('未识别到可用内容，请更换清晰图片。')
   if(kind==='schedule')return scheduleEditor(result.rows.slice(0,180))
   return modal('核对错题',mistakeForm(onlineAI(),result.rows.slice(0,15)))
  }
  if(f.id==='editTime'){
   const rows=readSchedule(f)
   if(!rows.length&&p.schedule?.rows?.length&&!confirm('确认移除全部个人课程？'))return
   p.schedule={rows,first:data.first}
   save();dialog.close();weekOffset=0
   if(!refreshLesson()){if(!lesson)go('tablet','schedule');else render()}
   return
  }
  if(f.id==='outside'){
   const n=addMistakes(f,p)
   bookTab=bookTopic='all';save();dialog.close();render();toast('已收录 '+n+' 道题');return
  }
  const text=data.file?.size?await readFile(data.file,true):data.table
  if(!f.isConnected||!dialog.open)return
  if((f.id==='sheet'||f.id==='timetableImport'&&!data.file?.name.endsWith('.json'))&&screenText(text))return safetyHold(screenText(text))
  if(f.id==='sheet')return modal('核对错题',mistakeForm(onlineAI(),readPaperText(text)))
  if(data.file?.name.endsWith('.json')){
   const o=JSON.parse(text)
   return scheduleEditor(normalize(o.rows),o.first)
  }
  scheduleEditor(parseSchedule(text))
 }catch(e){
  if(f.isConnected&&dialog.open){
   f.querySelector('.primary').disabled=false
   if(f.id==='scan')f.querySelector('small').textContent=''
   toast(e.message)
  }
 }
}

function deviceStart(){
 return `<section class="panel bellLock"><span>${icon(devices[device][0],32)}</span><h1>${devices[device][1]}预览</h1><p>先选一本教材，或创建自己的练习，再到这里继续学习。</p><div class="actions">${btn('device:tablet','回到平板','soft')}${btn('books','选择教材','primary')}</div></section>`
}
const teacher=teacherDesk({state,person:()=>p,demo,live,save,go,modal,dialog,toast,render,
 enter(kid,section){
  if(demo&&kid!==p)changeStudent(state.people.indexOf(kid))
  go('tablet',section)
 },
 tryLesson(){if(demo){visitingClass=true;refreshLesson(true)}},
 reset(){if(demo&&!live){leavingDemo=true;localStorage.removeItem(key);location.reload()}}
})
const studioSlot=()=>'<div id="studio"></div>'
const panels=portals({state,person:()=>p,demo,live,go,render,save,toast,dialog,modal})
let locked='',connectionError=''
const isAdult=(section=page)=>['school','parent','teacher'].includes(section)
function lockReason(){
 if(connectionError)return connectionError
 if(isAdult()||!demo&&!p.family)return ''
 const pause=blocked(state,p,live?.device||device)
 if(pause)return pause
 const cfg=effective(state,p)
 if(!cfg.create&&(page==='studio'||lesson?.mode==='create'))return '创作室暂未开放'
 if(!cfg.games&&(page==='games'||lesson?.mode==='games'))return '益智乐园暂未开放'
 return ''
}
function syncStudent(action){
 if(live?.role==='student')live.send(action).catch(e=>toast(e.message))
}
function updateFromHub(view,restore,action){
 connectionError=''
 if(view){
  const {people,...shared}=view
  Object.assign(state,shared)
  if(people&&live.role==='student'){
   // Personal decks and drafts stay in this tab. Only server-owned fields merge.
   const next=people[0]
   p.logs=[...next.logs,...p.logs.filter(l=>(l.localOnly||l.studio||l.external)&&l.deck!=='custom')]
   p.tasks=[...next.tasks||[],...p.tasks?.filter(t=>!t.from)||[]]
   if(next.decks?.custom){p.decks??={};p.decks.custom=next.decks.custom}
   for(const key of ['responses','focus','listens','family','usage','ack','watchFlags','teachLogs','praises','watchDeck','sailPoints','streak','pact','timeRequest','play'])if(next[key]!==undefined)p[key]=next[key]
  }else if(people){
   people.forEach((kid,i)=>Object.assign(state.people[i],kid))
  }
 }
 if(refreshLesson())return
 if(restore||locked!==lockReason())return render()
 if(locked||dialog.open)return
 if(live.role==='student'){
  if(action){
   if(['attempt','customAttempt','listen','focus'].includes(action.type))return
   return render()
  }
  if(restricted())return
  if(root.querySelector('input:focus,textarea:focus,select:focus,input:not(:placeholder-shown)[placeholder]'))return
  if(device==='watch')return render()
  if(device!=='tablet')return
  if(page==='games'){if(!club.isPlaying())render();return}
  if(session||!['home','plan','book','stats','commons','apps'].includes(page))return
 }else if(!action&&root.querySelector('form:focus-within,select:focus,form[data-edited]'))return
 render()
}
function render(){
 studio.cleanup()
 locked=lockReason()
 if(locked){
  silence();stopFocus();disposeRecording();club.exit();dialog.close();dark=false
  const req=p.timeRequest?.day===today()?p.timeRequest:null
  const canSound=!restricted()&&(!blocked(state,p,'bear')||!blocked(state,p,'audio'))
  const screenlessOffer=locked==='今天的屏幕时间已用完'&&canSound
   ?(!live?`<div class="tcActions">${btn('screenlessWeak',icon('paw-print',16)+'切换小帆玩偶/耳机无屏听练薄弱项（不占屏幕）','primary')}</div>`:'<p>护眼提示：今日听练时长仍开放，可拿起已配对的小帆玩偶音响或耳机继续无屏复习。</p>'):''
  const negotiate=locked==='今天的屏幕时间已用完'
   ?screenlessOffer+(req?`<p>${req.status==='pending'?'已向家长发出礼貌申请，请耐心等待回复…':'家长建议今天先让眼睛休息，明天再继续吧！'}</p>`
    :`<p>还差一点点想收个尾？每天可向家长礼貌申请 1 次：</p><div class="tcActions">${timeRequestChoices.map((c,i)=>btn('requestTime:'+i,c,'soft')).join('')}</div>`):''
  const options=connectionError?'':(!restricted()&&!live?btn('page:parent','家长端','soft')+(demo?btn('page:school','学校端','soft'):'')+btn('device:audio','耳机','soft')+btn('device:tablet','平板','soft'):'')+
   (!restricted()&&!blocked(state,p,device)?btn('home','回到首页','primary'):'')+
   (visitingClass?btn('exitTrial','返回教师工作台','soft'):'')
  root.innerHTML=networkBar()+'<section class="cpLock">'+icon('lock-keyhole',32)+'<h1>'+esc(locked)+'</h1><p>学习已暂停</p>'+negotiate+'<div class="tcActions">'+options+'</div></section>'
  return
 }
 if(page==='school'||page==='parent'){
  root.innerHTML=networkBar()+(page==='parent'?panels.familyView():panels.schoolView())
  return
 }

 if(!restricted()&&page==='teacher'&&device==='tablet'&&!session){
  root.innerHTML=networkBar()+teacher.view()
  return
 }
 if(restricted()){
  const content=lesson.mode==='closed'?lockView(p,lesson,lesson.stale):lesson.mode==='games'?club.view():lesson.mode==='create'?studioSlot():lessonApp?study():
   `<section class="panel bellLock"><h1>先选本课资料</h1><p>老师开放了${types[lessonSubject()].subject}练习。选好自己的教材和单元就可以开始。</p>${btn('books','选择教材','primary')}</section>`
  const strip=demo&&!live?(visitingClass?'<div class="demoStrip"><span>课堂模拟 · 学生视角</span>'+btn('exitTrial','返回教师工作台','soft')+'</div>':'<div class="demoStrip"><span>五年级三班 · 课堂锁定中</span>'+btn('page:teacher',icon('graduation-cap',16)+'教师工作台','text')+btn('page:parent','家长端','text')+btn('page:school','学校端','text')+'</div>'):''
  root.innerHTML=networkBar()+strip+'<main class="inLesson">'+classBanner(lesson)+content+'</main>'
  if($('#studio'))studio.mount()
  if($('#answer'))$('#answer').elements.word.focus({preventScroll:true})
  return
 }
 const view=device==='watch'?watch:device!=='tablet'&&!session&&!(device==='bear'&&companion)?deviceStart:device!=='tablet'?listening:session?study:{home,apps,studio:studioSlot,schedule:()=>weekly(p,onlineAI(),weekOffset,state.schedule),book:()=>book(p,bookTab,bookTopic),games:club.view,commons:()=>sharedWorks(state,p)+shelfView(),library:()=>library(p,libraryTab),stats:()=>stats(p,recordFilter),plan:()=>plan(p,dayOffset),lab:()=>lab(p)}[page]
 root.innerHTML=header()+'<main>'+(lesson?classBanner(lesson):'')+(page==='home'&&!session&&device==='tablet'?notices():'')+view()+'</main>'
 if($('#studio'))studio.mount()
 bindLab()
 if($('#topic'))$('#topic').onchange=e=>{bookTopic=e.target.value;render()}
 if($('#filter'))$('#filter').onchange=e=>{recordFilter=e.target.value;render()}
 if($('#subject'))$('#subject').onchange=e=>{subject=e.target.value;offset=0;render()}
 if($('#choose'))$('#choose').onchange=e=>begin(get(e.target.value))
 if($('#answer'))$('#answer').elements.word.focus({preventScroll:true})
}
function go(mode,section='home'){
 if(live){
  if(live.role!=='student'){mode='tablet';section=live.role}
  else{
   mode=live.device
   if(isAdult(section)||mode!=='tablet')section='home'
  }
 }
 if(section==='school'&&!demo){location.href='?demo=1&v=campus1#school';return}
 if(demo&&!live&&isAdult(section)){visitingClass=false;lesson=null;lessonApp=null}
 if(restricted()){render();return}
 teacher.lock()
 if(section==='teacher')teacher.focus()
 teacher.stop()
 club.exit()
 dark=false;stopFocus();silence();dialog.close()
 device=mode;page=section
 if(mode==='tablet'&&section!=='continue')session=null
 if(section==='continue')page='home'
 history.replaceState(null,'','#'+(mode==='tablet'?page:mode))
 if(mode==='bear'&&!session&&!p.apps.length)companion=true
 if(mode!=='tablet'&&!session&&p.apps.length)begin(p.apps[0])
 else if(mode==='watch'&&!session&&p.watchDeck?.cards?.length)handle('watchCustom')
 else render()
 window.scrollTo(0,0)
}
function route(){
 if(live&&live.role!=='student')return go('tablet',live.role)
 if(live&&!refreshLesson()&&!restricted())return go(live.device)
 if(live)return
 if(refreshLesson()||restricted())return
 const hash=location.hash.slice(1)
 if(hash.startsWith('start=')){
  const index=startSpace(state,location.hash)
  if(index>=0)return changeStudent(index)
  go('tablet');toast('请填写 1 至 6 个字的昵称。');return
 }
 if(hash.startsWith('reward=')){
  const code=hash.slice(7,607)
  const target=state.people.findIndex(v=>v.playCode===code.split('.')[0])
  if(target>=0&&target!==state.index)changeStudent(target)
  go('tablet','games');club.reward(code);return
 }
 if(hash.startsWith('method=')){
  go('tablet','commons')
  try{
   const items=unpack(hash.slice(7))
   const last=items.at(-1)
   if(shared(last.id))return showMethod(last.id)
   incoming=items
   return modal('同学分享的学习方法',`<p>${esc(titleOf(last))} · ${planText(last.app)}</p><small>来自链接的匿名分享。加入本机书架后可以试用和改编。</small><div class="actions">${btn('close','取消','text')}${btn('join','加入书架','primary')}</div>`)
  }catch{toast('这个方法链接不完整，请重新复制。');return}
 }
 go(Object.hasOwn(devices,hash)?hash:'tablet',Object.hasOwn(pages,hash)||['schedule','teacher','parent','school'].includes(hash)?hash:'home')
}
function changeStudent(index){
 studio.clear()
 lastSync=0;weekOffset=0
 club.exit();bookTab='all';bookTopic='all';pendingReport=null
 shelfTab='all';subject='all';offset=0;resetLab();libraryTab='decks';dayOffset=0;recordFilter='all';editDeckID=null;inspectID=null
 stopFocus();companion=false;focusDuration=remaining=300;state.index=index;p=state.people[index];lastSync=0;session=null;save();if(!refreshLesson())go('tablet');syncRoom()
}
function confirmAction(title,action,desc){
 modal(title,`<p>${desc}</p><div class="actions">${btn('close','取消','text')}${btn(action,'确认','primary')}</div>`)
}
function commit(){save();dialog.close();render()}
let incoming,gptBase,gptOriginal
function materialEditor(d){
 return `<details open class="materials"><summary>核对 GPT 生成的 ${d.rows.length} 道题</summary>${d.rows.map((row,i)=>`<div class="materialRow">
 ${row.map((v,j)=>`<input value="${esc(v)}" aria-label="第 ${i+1} 题${['题目','答案','例句'][j]}" maxlength="160" ${j<2?'required':''}>`).join('')}</div>`).join('')}</details>`
}
const materialRows=()=>Array.from(document.querySelectorAll('.materialRow'),r=>Array.from(r.children,i=>i.value.trim()))
function missingCourse(type){
 modal('先选择学习资料',`<p>还没有关联${type?types[type].subject:''}教材。选好单元后，就可以用「本课」创作练习。</p><div class="actions">${btn('close','返回','text')}${btn('books','选择教材','primary')}</div>`)
}
function chooseCourse(text){
 if(!Object.keys(p.courses).length)return missingCourse()
 modal('想练哪一课？',`<p>选择资料后，可以继续调整练习。</p>`+Object.keys(p.courses).map(type=>btn('coursePrompt:'+type,icon(types[type].icon)+esc(source(p,courseApp(p,type))),'person')).join(''))
 $('#dialog').dataset.request=text
}
function askGPT(base,auto=false){
 if(!onlineAI())return safetyHold('age')
 gptBase=base;gptOriginal=base?original:null

 const text=$(base?'#modify input':'#prompt input')?.value||''
 modal(base?'用 Astra 调整':'用 GPT 创作',`<form id="generate">
 <label>想怎么练？<textarea required rows="4" maxlength="240" placeholder="比如，做一组海洋动物单词，先听音，再拼写，每个词配一句英文例句。">${esc(text)}</textarea></label>
 <p>这段话将发给 OpenAI。${base?'会附上内置练习设置。':'提到本课时，会附上内置练习设置。'}请用学习主题描述需求，别填姓名、学校或联系方式。</p>
 <small role="status"></small><div class="actions">${btn('backGPT','返回','text')}${btn('localCreate','改用本地','text')}<button class="primary">生成并预览</button></div></form>`)
 if(auto)$('#generate').requestSubmit()
}
async function generate(f){
 const text=f.querySelector('textarea').value.trim()
 const subject=gptBase?null:courseType(text,p)
 if(subject==='choose')return toast('请写明本课英语或本课数学。')
 if(subject&&!p.courses[subject])return missingCourse(subject)
 const base=subject?courseApp(p,subject):gptBase
 const wire=base&&!decks[base.deck]?{...base,deck:makeApp(base.type).deck}:base
 if(!text||/https?:|www\.|@|\d{7}|[<>]|sk-[\w-]{12}/i.test(text))return toast('请只填写学习主题和练习方式。')
 const status=f.querySelector('small'),send=f.querySelector('.primary')
 send.disabled=true;status.textContent='正在设计练习…'
 try{
  const res=await fetch('/api/create',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({band:ageBand(p.grade),text,base:wire?recipe(wire):null}),signal:AbortSignal.timeout(85000)})
  const response=await res.json()
  if(!f.isConnected||!dialog.open)return
  if(response.hold||inspect(response))return safetyHold(response.hold||inspect(response))
  if(!res.ok)throw Error()
  const {a,material}=response
  if(subject&&(material||a.deck!==wire.deck)){status.textContent='这次没有匹配本课资料。请重新描述，或返回首页使用本地创作。';return}
  const next={...(base||makeApp(a.type)),...recipe(a),name:a.name}
  if(wire!==base&&!material)next.deck=base.deck
  if(base&&next.type!==base.type){status.textContent='调整时请保持原学科，换学科可以新建应用。';return}
  edit(next,gptOriginal,material?'GPT 新编资料 · 核对题目后保存到个人知识库':'Astra 创作 · '+deck(next).name+' · '+planText(a),material)
 }catch{status.textContent='这次没有生成合适的练习。请简化需求重试，或返回本地创作。'}
 finally{send.disabled=false}
}
function showMethod(id){
 const r=shared(id)
 if(r)modal(esc(titleOf(r)),details(state,p,r))
}
function toShelf(tab='all'){
 shelfTab=tab;subject='all';offset=0;go('tablet','commons')
}
function remix(r,trial=false){
 const a=makeApp(r.app.type,{...r.app,parent:r.id,name:titleOf(r).slice(0,16)})
 if(trial)return launch(a,true)
 if(session){go('tablet','commons')}
 edit(a,null,'改编自「'+titleOf(r)+'」 · 使用自己的学习记录')
}
async function copyMethod(r){
 const link=shareLink(state,r)
 try{await navigator.clipboard.writeText(link);toast('已复制方法链接，拿到链接的同学可以查看并改编')}
 catch{modal('复制方法链接',`<p>拿到链接的人都能查看这份方法。</p><textarea id="shareURL" readonly>${esc(link)}</textarea>`);$('#shareURL').select()}
}

function runCorrections(list,task){
 list=list.filter(x=>x.available)
 if(!list.length)return toast('这组题已完成，或原资料已经移除。')
 dialog.close()
 const first=practiceApp(list[0])
 begin(first,first.mode,list.map(x=>x.row),list.length,false,{list,task,clean:true,app:first})
 window.scrollTo(0,0)
}
function handle(action,id){
 if(connectionError)return
 if(live&&['profile','switch','fresh','newBlank','pair','empty'].includes(action))return
 if(lockReason()&&!['page','device','home','exitTrial','requestTime','screenlessWeak'].includes(action))return
 if(action==='exitTrial'&&demo&&visitingClass){
  visitingClass=false;refreshLesson(true);go('tablet','teacher');return
 }
 if(refreshLesson())return
 if(lesson?.mode==='closed'&&!(demo&&!live&&action==='page'&&isAdult(id))&&!['close','editSchedule','deleteRow','insertRow','pair'].includes(action))return
 if(action==='home'&&restricted())return
 if(action.startsWith('game-'))return club.action(action.slice(5),id)
 if(action.startsWith('book-')){
  switch(action){
   case 'book-tab':bookTab=id;render();break
   case 'book-topic':bookTopic=id;bookTab='all';render();break
   case 'book-practice':runCorrections(entries(p).filter(x=>x.stage<2&&x.available&&(bookTopic==='all'||x.group===bookTopic)).slice(0,5));break
   case 'book-one':runCorrections(entries(p).filter(x=>x.i===+id));break
   case 'book-pushWatch':{
    let deckData
    try{deckData=buildMistakeWatchDeck(p,entries(p))}catch(err){return toast(err.message)}
    if(!deckData)return toast('当前没有待巩固的错题或手表卡壳题。')
    pushWatchDeckData(deckData).then(msg=>{render();toast(msg)}).catch(err=>toast(err.message))
    break
   }
   case 'book-variant':{
    const target=entries(p).find(x=>x.i===+id)
    if(!target)break
    const vars=generateMathVariants(target.row[0],2)
    if(!vars.length)return toast('这道题暂不支持自动生成算式变式。')
    const varApp=makeApp('math',{id:'math-variants',name:(target.skill||'数学')+' · 变式微练',deck:target.deck==='decimal'?'decimal':'numbers',mode:'times',goal:vars.length})
    dialog.close();begin(varApp,'times',vars,vars.length);window.scrollTo(0,0)
    toast('已生成 '+vars.length+' 道同考点变式题，试试看真懂了吗！')
    break
   }
   case 'book-share':modal('家校联动',familyModal(p));break
   case 'book-preview':{
    pendingReport=report(p,id)
    if(!pendingReport)return toast('目前没有需要复练的知识点。')
    modal(pendingReport.title,pendingReport.preview);break
   }
   case 'book-download':if(pendingReport?.role===id){exportReport(p,pendingReport);save();pendingReport=null;dialog.close();toast('已下载，请手动交给对应的老师或家长。')}break
   case 'book-task':{
    const task=p.responses.find(r=>r.id===id)
    runCorrections(entries(p).filter(x=>x.group===task.group&&x.stage<2&&x.available).slice(0,task.limit),task)
    break
   }
  }
  return
 }

 if(action.startsWith('idea-')){
  const r=shared(id)
  r.ideas=[...new Set([...(r.ideas||[]),action.slice(5)])];save();showMethod(id);return
 }
 const a=get(id)
 switch(action){
  case 'week':weekOffset=+id?weekOffset+(+id):0;render();break
  case 'pair':joinForm();break
  case 'editSchedule':scheduleEditor();break
  case 'importSchedule':modal('导入课表',importForm(onlineAI()));break
  case 'exampleSchedule':$('#timetableImport textarea').value=sampleGrid;break
  case 'insertRow':$('#schoolRows').insertAdjacentHTML('beforeend',timetableRow());$('#schoolRows').lastElementChild.scrollIntoView({block:'nearest'});break
  case 'exportSchedule':download(JSON.stringify(p.schedule),'SAIL-班级课表.json','application/json');break
  case 'outside':modal('添加错题',mistakeForm(onlineAI()));break
  case 'scan':modal('识别学习资料',scanForm(id));break
  case 'sheet':modal('导入题目表',`<form id="sheet"><p>支持 Excel、CSV 和文本，每行按题目、正确答案、原答案、学科、知识点、提示排列。前两项必填。</p><input name="file" type="file" accept=".xlsx,.csv,.txt,.docx,.pdf"><label>或直接粘贴<textarea rows="5" name="table" placeholder="1.44 ÷ 0.6,2.4,24,数学,小数除法"></textarea></label><div class="actions"><button class="primary">核对错题</button></div></form>`);break
  case 'books':{
   if($('#welcome')&&!dialog.open)return $('#welcome').requestSubmit()
   openBooks();break
  }
  case 'coursePrompt':promptToApp(types[id].subject+dialog.dataset.request);break
  case 'earth':edit(createLocal('五年级 Unit 6 英语单词，每天 6 个，先选义再拼写，学会一个种一棵树'),null,'示例词表 · '+decks.earth.name);break
  case 'localCreate':{
   const t=$('#generate textarea').value
   original=gptOriginal;generated=null
   if(gptBase)edit(gptBase,gptOriginal,'本地调整')
   promptToApp(t,gptBase);break
  }
  case 'gpt':askGPT(null);break
  case 'backGPT':if(gptBase)edit(gptBase,gptOriginal,'继续编辑');else dialog.close();break
  case 'shelf':toShelf(id);break
  case 'offset':offset=+id;render();window.scrollTo(0,0);break
  case 'detail':showMethod(id);break
  case 'pickShare':{
   const apps=p.apps
   if(!apps.length)return toast('先创建一个应用，就可以分享自己的学习方法。')
   modal('选择一个应用',apps.map(x=>btn((decks[x.deck]?'share:':'adaptDeck:')+x.id,icon(types[x.type].icon)+esc(x.name)+icon('chevron-right'),'person')).join('')+'<p>选择内置资料给同学试用。导入的资料和 GPT 新编题目留在个人空间。</p>');break
  }
  case 'share':if(a&&decks[a.deck])modal('分享学习方法',publishForm(a));break
  case 'adaptDeck':{
   const a=get(id)
   modal('只分享练习方法',`<form id="adaptDeck" data-id="${id}"><p>个人资料留在你的空间。选一份内置资料，给同学试用这套方法。</p>
   <label>试用资料<select name="deck">${select(Object.fromEntries(Object.entries(decks).filter(([,d])=>d.type===a.type).map(([k,d])=>[k,d.name])))}</select></label>
   <div class="actions"><button class="primary">预览分享内容</button></div></form>`);break
  }
  case 'collect':{
   p.savedApps??=[]
   if(p.savedApps.includes(id))p.savedApps=p.savedApps.filter(k=>k!==id)
   else p.savedApps.push(id)
   save();render();if(dialog.open)showMethod(id);break
  }
  case 'trial':case 'remix':remix(shared(id),action==='trial');break
  case 'shelfWatch':{
   const r=shared(id)
   if(!r)break
   let deckData
   try{deckData=recipeToWatchDeck(r,p)}catch(err){return toast(err.message)}
   if(!deckData)return toast('这份方法暂时无法转为手表卡组。')
   pushWatchDeckData(deckData).then(msg=>{dialog.close();render();toast(msg)}).catch(err=>toast(err.message))
   break
  }
  case 'artWatch':{
   const art=(state.artworks||[]).find(w=>w.id===id&&w.status==='approved')
   if(!art)break
   const deckData=extractWatchDeck(art.project)
   if(!deckData)return toast('这件作品没有问答卡片，可在平板上直接体验。')
   pushWatchDeckData(deckData).then(msg=>{render();toast(msg)}).catch(err=>toast(err.message))
   break
  }
  case 'screenlessWeak':startScreenlessWeak();break
  case 'link':if(canChat(p))copyMethod(shared(id));else toast('请和大人一起使用自己的练习。');break
  case 'join':{
   if(!incoming)break
   for(const x of incoming){
    if(state.shelf.some(prev=>prev.id===x.id))continue
    state.shelf.unshift(x)
   }
   const id=incoming.at(-1).id;incoming=null;commit();showMethod(id);break
  }
  case 'suggest':modal('试过以后，你希望…',Object.entries(ideas).map(([k,v])=>btn('idea-'+k+':'+id,v,'person')).join('')+'<p>建议保存在本机书架，同一条只显示一次。</p>');break
  case 'retract':confirmAction('从本机书架移除？','withdraw:'+id,'已复制的链接和同学保存的改编版仍可使用。');break
  case 'withdraw':{
   const item=shared(id)
   if(item&&(item.author===p.author||item.external)){
    item.hidden=true
    for(const student of state.people)student.savedApps=student.savedApps?.filter(k=>k!==id)
    commit()
   }
   break
  }
  case 'voicePick':silence();render();modal('小帆的声音',voicePanel(p,canGenerate));break
  case 'audition':$('#voicePanel').elements.voice.value=id;speak([clips.preview],null,id);break
  case 'voiceDemo':speak([clips.sample],null,$('#voicePanel').elements.voice.value);break
  case 'mute':silence();break
  case 'studioEdit':if(a){studio.editLesson(a);go('tablet','studio')}break
  case 'project':case 'fork':studio.open(id,action==='fork');go('tablet','studio');break
  case 'withdrawArt':
   if(live)return live.send({type:'withdraw',id}).then(()=>{studio.clear();commit()}).catch(e=>toast(e.message))
   state.artworks=state.artworks.filter(w=>w.id!==id||w.author!==p.author);studio.clear();commit();break
  case 'guard':safetyInfo();break
  case 'helpNow':safetyHold('help');break
  case 'safeIdea':studio.example(id);go('tablet','studio');break
  case 'reportArt':modal('举报并隐藏',`<p>提交后作品会从共创社区隐藏，等待老师复核。你不需要填写姓名。</p><form id="reportArt" data-id="${id}"><label>原因<select name="reason">${select(reasons)}</select></label><div class="actions">${btn('close','取消','text')}<button class="primary">提交举报</button></div></form>`);break
  case 'page':go('tablet',id);break
  case 'home':go('tablet');break
  case 'device':go(id,'continue');break
  case 'profile':club.pause();stopFocus();silence();render();profile();break
  case 'switch':changeStudent(+id);break
  case 'fresh':confirmAction('再从第一步开始？','newBlank','会用当前昵称新建一个空白空间。已有的课程和学习记录留在原空间。');break
  case 'newBlank':{
   const next=student({name:p.name})
   if(p.entry){next.entry=p.entry;delete p.entry}
   state.people.push(next);changeStudent(state.people.length-1);break
  }
  case 'firstCreate':{
   const f=$('#welcome')
   if(f)f.requestSubmit(f.querySelector('[value=skip]'))
   go('tablet','studio');break
  }
  case 'add':modal('新建学习空间',`<form id="new"><label>昵称<input name="name" required maxlength="6" placeholder="用昵称就好"></label><label>年级<input name="grade" maxlength="8" placeholder="选填"></label><div class="actions"><button class="primary">创建</button></div></form>`);break
  case 'clear':confirmAction('清空当前学生的练习记录？','empty','清空后，进度和错题会一起重置。应用及词表会保留。');break
  case 'empty':p.logs=[];p.sent=[];p.responses=[];bookTopic='all';p.focus=[];p.listens=[];save();go('tablet');break
  case 'skipPact':pactSkippedDay=today();render();break
  case 'setPact':{
   const choice=Number(id)
   if(live){live.send({type:'setPact',choice}).then(msg=>toast(msg||'已立下今日微契约！')).catch(e=>toast(e.message));break}
   try{const msg=setPact(p,choice);checkPactProgress(p,awardPoints);save();render();toast(msg)}catch(e){toast(e.message)}
   break
  }
  case 'requestTime':{
   const choice=Number(id)
   if(live){live.send({type:'requestTime',choice}).then(msg=>{render();toast(msg||'已发送延时申请。')}).catch(e=>toast(e.message));break}
   try{const msg=requestExtraTime(p,choice);save();render();toast(msg)}catch(e){toast(e.message)}
   break
  }
  case 'seenPraise':{
   const pr=p.praises?.find(x=>x.id===id)
   if(pr){pr.seen=true;save();syncStudent({type:'seenPraise',id});render();toast('继续加油！')}
   break
  }
  case 'ackNotice':{
   if(live)return syncStudent({type:'ackNotice',id})
   p.ack??=[]
   if(!p.ack.includes(id))p.ack.unshift(id)
   save();render();toast('通知已确认收到。');break
  }
  case 'watchFlag':{
   if(!session||session.preview||session.flagged)break
   session.flagged=true
   const cur=active(),row=session.row
   if(live&&['earth','decimal'].includes(cur.deck)){
    const idx=pool(cur,p).findIndex(r=>r[0]===row[0]&&r[1]===row[1])
    if(idx>=0)syncStudent({type:'flag',deck:cur.deck,row:idx})
   }else if(live&&cur.deck==='watch-custom'&&p.watchDeck?.cards){
    const idx=p.watchDeck.cards.findIndex(c=>c[0]===row[0]&&c[1]===row[1])
    if(idx>=0)syncStudent({type:'flag',deck:'custom',row:idx})
   }else{
    p.watchFlags??=[]
    if(!p.watchFlags.some(f=>!f.resolved&&f.deck===cur.deck&&f.row[0]===row[0]))
     p.watchFlags.unshift({id:unique(),deck:cur.deck,row:row.slice(0,3),label:row[0],day:today(),at:Date.now(),resolved:false})
    save()
   }
   render();toast('已标记，稍后可在平板端「错题本」深挖或做成复习工具。');break
  }
  case 'watchTeach':{
   if(!session||session.taught)break
   session.taught=true
   const cur=active(),row=session.row||[p.watchDeck?.cards?.[0]?.[0]||'今日收获']
   if(live&&['earth','decimal'].includes(cur.deck)){
    const idx=pool(cur,p).findIndex(r=>r[0]===row[0]&&r[1]===row[1])
    if(idx>=0)syncStudent({type:'teachDone',deck:cur.deck,row:idx})
   }else if(live&&cur.deck==='watch-custom'&&p.watchDeck?.cards?.length){
    const idx=Math.max(0,p.watchDeck.cards.findIndex(c=>c[0]===row[0]))
    syncStudent({type:'teachDone',deck:'custom',row:idx})
   }else{
    p.teachLogs??=[]
    p.teachLogs.unshift({id:unique(),deck:cur.deck,label:row[0],day:today(),at:Date.now(),praised:false})
    touchStreak(p);checkPactProgress(p,awardPoints);awardPoints(p,10);save()
   }
   render();toast('已记录「讲给家人听」！家人可在家长端点赞鼓励。');break
  }
  case 'watchTab':stopFocus();watchTab=id;render();break
  case 'watchRegular':if(p.apps.length)begin(p.apps[0]);break
  case 'watchCustom':{
   if(!p.watchDeck?.cards?.length)return toast('还没有同步到手表的小工具，先在 SAIL Studio 生成并同步吧。')
   const rows=p.watchDeck.cards.map(c=>[c[0],c[1],c[4]||''])
   p.decks['watch-custom']={type:'cards',name:p.watchDeck.title,rows}
   const customApp=makeApp('cards',{id:'watch-custom',name:p.watchDeck.title,deck:'watch-custom',mode:'flip',goal:rows.length})
   begin(customApp,'flip',rows,rows.length)
   break
  }
  case 'flag-resolve':{
   const f=p.watchFlags?.find(x=>x.id===id)
   if(f){f.resolved=true;save();syncStudent({type:'resolveFlag',id});render();toast('已标记为弄懂。')}
   break
  }
  case 'flag-practice':{
   const f=p.watchFlags?.find(x=>x.id===id)
   if(!f)break
   let target=p.apps.find(x=>x.deck===f.deck)
   if(!target){
    const fallbackDeck=decks[f.deck]||p.decks?.[f.deck]?f.deck:'flag-review'
    if(fallbackDeck==='flag-review')p.decks['flag-review']={type:'cards',name:'手表卡壳题复练',rows:[f.row]}
    target=makeApp('cards',{name:'手表卡壳题复练',deck:fallbackDeck,mode:'flip'})
   }
   f.resolved=true;save();syncStudent({type:'resolveFlag',id})
   begin(target,target.mode,[f.row],1);window.scrollTo(0,0);break
  }
  case 'flag-studio':{
   const f=p.watchFlags?.find(x=>x.id===id)
   if(!f)break
   const fake=makeApp('cards',{name:f.label.slice(0,12)+' · 攻坚工具',deck:f.deck})
   studio.editLesson({...fake,customRows:[f.row]})
   f.resolved=true;save();syncStudent({type:'resolveFlag',id})
   go('tablet','studio');toast('已带入 SAIL Studio，试试做成复习小工具！');break
  }
  case 'close':dialog.close();break
  case 'lab':resetLab(id);render();break
  case 'compare':compareGraph();render();break
  case 'preset':preset(+id);render();break
  case 'saveLab':{
   const current=experiment()
   modal('保存实验',`<form id="labName"><label>实验名称<input name="name" maxlength="36" value="${esc(current.name)}" required></label><div class="actions"><button class="primary">保存到我的实验</button></div></form>`);break
  }
  case 'loadLab':{const e=p.experiments[id];resetLab(e.kind,e.params);render();window.scrollTo(0,0);break}
  case 'dropLab':confirmAction('删除这次实验？','removeLab:'+id,'保存的参数会一并移除。');break
  case 'removeLab':p.experiments.splice(+id,1);commit();break
  case 'date':dayOffset=+id;render();break
  case 'task':case 'editTask':modal(id?'编辑任务':'添加任务',taskForm(p,dayOffset,p.tasks?.find(t=>t.id===id)));break
  case 'toggleTask':{const t=p.tasks.find(t=>t.id===id);if(live&&t.from)return syncStudent({type:'done',id,done:!t.done})
   t.done=!t.done;commit();break}
  case 'dropTask':confirmAction('删除任务？','removeTask:'+id,'关联的应用和记录会保留。');break
  case 'removeTask':p.tasks=p.tasks.filter(t=>t.id!==id);commit();break
  case 'review':modal(esc(a.name)+' · 复习安排',reviewBody(p,a));break
  case 'due':case 'revisit':{
   const rows=(action==='due'?due(p,a):reviewSchedule(p,a)).map(i=>i.row)
   dialog.close();begin(a,a.mode,rows);window.scrollTo(0,0);break
  }
  case 'notesTab':libraryTab='notes';go('tablet','library');break
  case 'quick':if(!p.apps.length)return openBooks();modal('只练 5 题',p.apps.map(x=>btn('five:'+x.id,icon(types[x.type].icon)+esc(x.name)+icon('chevron-right'),'person')).join(''));break
  case 'five':dialog.close();begin(a,a.mode,null,5);window.scrollTo(0,0);break
  case 'exportCSV':download(csv(p),'SAIL-学习记录-'+today()+'.csv','text/csv;charset=utf-8');break
  case 'study':launch(a);break
  case 'alt':
   if(['poem','cards'].includes(a.type)){device=live?.device||'audio';history.replaceState(null,'','#audio');begin(a)}
   else if(a.type==='math')edit(a,a)
   else begin({...a,steps:[]},'dict')
   window.scrollTo(0,0);break
  case 'edit':edit(a,a);break
  case 'manual':edit(makeApp('words'));break
  case 'type':edit(makeApp(id));break
  case 'addStep':flow.push(id);showPreview();break
  case 'removeStep':if(flow.length>1){flow.splice(+id,1);$('#config').elements.mode.value=flow[0];showPreview()}break
  case 'prompt':$('#prompt input').value=prompts[id];promptToApp(prompts[id]);break
  case 'delete':
   confirmAction('删除这个应用？','remove:'+id,'历史答题记录仍保留在学习记录中。');break
  case 'remove':{
   p.apps=p.apps.filter(x=>x!==a)
   if(matchesCourse(p,a)&&!p.apps.some(x=>x.type===a.type&&matchesCourse(p,x)))delete p.courses[a.type]
   if(p.pin===id)delete p.pin
   commit();break
  }
  case 'duplicate':{
   const {previous,...copy}=a
   edit({...copy,id:makeApp(a.type).id,name:(a.name===decks[a.deck]?.title?a.name:a.name.slice(0,12))+' 副本'});break
  }
  case 'pin':p.pin=a.id;p.apps=[a,...p.apps.filter(x=>x!==a)];commit();toast('已置顶到学习首页');break
  case 'undo':Object.assign(a,a.previous,{previous:null});commit();toast('已恢复上一版设置');break
  case 'mistakes':{
   const rows=mistakes(p,a)
   const all=btn('page:book',icon('book-marked',16)+'查看全部错题和知识点','soft')
   modal(a.type==='words'?'错词本':'错题本',all+(rows.length?
   rows.map(r=>`<div class="row"><b class="grow">${esc(r[0])}</b>${esc(r[1])}</div>`).join('')+btn('retry:'+id,'重练 '+rows.length+' 题','primary retry'):'<p>暂时没有需要重练的题目。</p>'));break
  }
  case 'retry':dialog.close();begin(a,a.mode,mistakes(p,a));window.scrollTo(0,0);break
  case 'libraryTab':libraryTab=id;render();break
  case 'editDeck':case 'import':editDeckID=id||null;showImport(modal,p.decks[id],toast);break
  case 'sayRow':{
   const d=deck({deck:inspectID})
   const rows=d.rows||pool(makeApp('math',{deck:inspectID}),p)
   silence();speak(rows[id].slice(0,2));break
  }
  case 'deleteDeck':
   if(p.paperDeck===id)return toast('这份资料由错题本管理。')
   if(p.courses.words?.deck===id)return toast('请先在「我的教材」里换一份词表。')
   if(p.apps.some(x=>x.deck===id||x.previous?.deck===id))return toast('有应用或上一版设置仍在使用这份资料。请先调整应用。')
   confirmAction('删除资料？','removeDeck:'+id,'只删除资料，学习记录会保留。');break
  case 'removeDeck':delete p.decks[id];commit();break
  case 'recallItem':case 'dropItem':case 'removeItem':{
   const item=libraryTab==='stars'?p.stars[id]:Object.values(p.notes).reverse()[id]
   if(action==='dropItem')return confirmAction(libraryTab==='stars'?'取消收藏？':'删除笔记？','removeItem:'+id,'这项操作不会影响答题记录。')
   if(action==='removeItem'){
    if(libraryTab==='stars')p.stars.splice(+id,1)
    else delete p.notes[item.key]
    commit();break
   }
   const app=get(item.id)?.deck===item.deck?get(item.id):p.apps.find(x=>x.deck===item.deck)
   begin(app,app.mode,[item.row]);window.scrollTo(0,0);break
  }
  case 'inspect':inspectDeck(id);break
  case 'use':edit(makeApp(deck({deck:id}).type,{deck:id,...(decks[id]?.topic?{mode:'apply'}:{}),name:decks[id]?.title||deck({deck:id}).name.slice(0,12)+'练习'}));break
  case 'hint':{
   const val=$('#answer input')?.value
   session.hint=!session.hint;session.usedHint=true;render();if(val)$('#answer input').value=val;break
  }
  case 'star':{
   const star=isStar()
   p.stars=star?p.stars.filter(s=>s.key!==currentItem()):[itemData(),...(p.stars||[])]
   save();const el=$('[data-act="star"]');el.classList.toggle('chosen',!star);el.innerHTML=icon('star',17)+(star?'收藏':'已收藏');break
  }
  case 'note':modal('学习笔记',`<p>${esc(session.row[0])}</p><form id="note"><textarea name="text" maxlength="600" rows="6" placeholder="写下记忆方法、易错点或思路">${esc(getNote())}</textarea><div class="actions">${getNote()?btn('dropNote','删除笔记','danger'):''}<button class="primary">保存笔记</button></div></form>`);break
  case 'dropNote':delete p.notes[currentItem()];commit();break
  case 'answer':answer(session.answers[id]);break
  case 'yes':answer(true);break
  case 'no':answer(false);break
  case 'next':next();break
  case 'restart':begin(active(),session.steps[0],null,lessonApp?5:null);break
  case 'read':readQuestion();break
  case 'reveal':session.reveal=true;render();break
  case 'listenAgain':case 'listenGot':
   if(session.reveal&&session.result===null&&!session.preview){answer(action==='listenGot');next()}
   break
  case 'play':if(session.end)return;play(true);break
  case 'dark':dark=true;render();break
  case 'bright':dark=false;render();break
  case 'record':silence();render();recordModal(session.row,modal,readQuestion,silence);break
  case 'listenOptions':silence();render();modal('听练设置',settings(p));break
  case 'startFocus':companion=true;go('bear','continue');break
  case 'quiet':case 'follow':
   stopFocus();silence();companion=action==='quiet'||!session;render()
   if(action==='follow'&&!session)modal('小帆的声音',voicePanel(p,canGenerate))
   break
  case 'focus':focus();break
  case 'minutes':case 'resetFocus':stopFocus();silence();if(id)focusDuration=+id*60;remaining=focusDuration;render();break
  case 'replay':silence();play(false,100);break
  case 'forward':case 'prev':{
   const was=playback;skip(action==='prev'?-1:1);if(was)play();break
  }
 }
}
document.addEventListener('change',e=>{
 const el=e.target
 if(live&&isAdult()&&el.form)el.form.dataset.edited='1'
 if(el.id==='cpTopic')panels.topic(el.value)
 if(page==='teacher'&&el.dataset.teacherSelect)teacher.change(el.dataset.teacherSelect,el.value)
})
document.addEventListener('click',e=>{
 const port=e.target.closest('[data-port]')
 if(port&&['parent','school'].includes(page))return panels.act(port.dataset.port,page)
 const teacherButton=e.target.closest('[data-teach]')
 if(teacherButton&&page==='teacher'&&!refreshLesson()&&!restricted())return teacher.act(teacherButton.dataset.teach)
 const button=e.target.closest('[data-act]')
 if(button?.dataset.act==='deleteRow'){button.closest('.scheduleRow').remove();return}
 if(button){
  const f=$('#welcome')
  if(f&&['import','page:schedule'].includes(button.dataset.act))f.requestSubmit(f.querySelector('[value=skip]'))
  handle(...button.dataset.act.split(':'))
 }
})
document.addEventListener('input',e=>{
 if(e.target.id==='find')filterRows(e.target)
 if(e.target.dataset.field==='day'){
  const row=e.target.closest('.scheduleRow'),special=e.target.value==='date'
  row.querySelector('[data-field=date]').hidden=!special
  row.querySelector('[data-field=repeat]').hidden=special
 }
})
document.addEventListener('submit',async e=>{
 e.preventDefault()
 if(refreshLesson())return
 const f=e.target, data=Object.fromEntries(new FormData(f))
 if(lockReason())return
 if(['parent','school'].includes(page)&&['familyPlan','familyFeedback','familyLimits','campusNews','campusRules'].includes(f.id))return panels.submit(f.id,data,page)
 if(['prompt','modify','config','generate','import','outside','bookScan','note','answer','task','labName','books','editTime','welcome','prefs','new'].includes(f.id)){
  const values=[...f.querySelectorAll('input:not([type]),input[type=text],textarea')].map(i=>i.value)
  const risk=inspect(values)
  if(risk){if(['prompt','answer'].includes(f.id))f.reset();safetyHold(risk);return}
 }
 if(page==='teacher'&&['tcFeedback','tcPlan','tcAuth'].includes(f.id))return teacher.submit(f.id,data)
 if(f.id==='welcome'){
  p.name=data.name.trim()||'同学';p.grade=data.grade;p.welcome=false;save();render()
  if(e.submitter?.value!=='skip')openBooks()
  return
 }
 if(data.name!==undefined&&!data.name.trim()){toast('请填写名称');return}
 switch(f.id){
  case 'reportArt':{
   const w=state.artworks?.find(x=>x.id===f.dataset.id&&x.author!==p.author&&x.status==='approved')
   if(w&&live){
    try{await live.send({type:'report',id:w.id,reason:data.reason});studio.clear();commit();toast('已隐藏，等待老师复核。')}
    catch(err){toast(err.message)}
    return
   }
   if(w){decide(w,'report',data.reason);studio.clear();commit();toast('已隐藏，等待老师复核。')}
   break
  }
  case 'voicePanel':silence();p.voice=data.voice;p.cloud=!!data.cloud;commit();break
  case 'roleFeedback':case 'rolePlan':
   if(page!=='parent')return
   try{const msg=roleAction(p,page,f.id,data);commit();toast(msg)}catch(err){toast(err.message)}
   break
  case 'pair':await syncRoom(data.code.trim().toUpperCase());break
  case 'timetableImport':case 'scan':case 'editTime':case 'outside':case 'sheet':await ingest(f,data);break
  case 'reward':await club.claim(data.token);break
  case 'reply':{
   const current=p
   if(!data.receipt||data.receipt.size>4096)return toast('请选择下载的回执文件。')
   try{
    const value=JSON.parse(await data.receipt.text())
    if(current!==p||!dialog.open)return
    receive(p,value);commit();toast('反馈已加入错题本。')
   }catch(error){toast(error instanceof SyntaxError?'无法读取回执文件。':error.message)}
   break
  }
  case 'bookScan':{
   const rows=materialRows()
   let id
   if(data.type==='words'&&rows.length){
    if(rows.some(r=>!r[0]||!r[1]))return toast('请补全词表')
    id=unique();p.decks[id]={name:(data.unit||data.label||'识别的单词').slice(0,20),type:'words',rows};save()
   }
   openBooks()
   const edition=$('#books [data-edition="'+data.type+'"]')
   edition.value='';edition.onchange()
   const fields=$('#books').elements
   fields[data.type+'Book'].value=data.label
   fields[data.type+'Unit'].value=data.unit
   if(id)fields.wordsDeck.value=id
   break
  }
  case 'books':{
   const only=lessonSubject()
   try{setCourses(p,data,only)}catch(err){return toast(err.message)}
   p.welcome=false
   save();dialog.close()
   if(only)refreshLesson(true)
   else{go('tablet');toast('已按所选资料更新首页')}
   break
  }
  case 'generate':generate(f);break
  case 'adaptDeck':{
   const a=get(f.dataset.id)
   if(decks[data.deck]?.type===a.type)modal('分享学习方法',publishForm({...a,deck:data.deck}))
   break
  }
  case 'publish':{
   if(!canChat(p))return toast('请和大人一起使用自己的练习。')
   const a=get(f.dataset.id)
   if(!a||decks[f.dataset.deck]?.type!==a.type)break
   const r=snapshot({...a,deck:f.dataset.deck},p.author,data)
   const same=state.shelf.find(item=>!item.external&&!item.hidden&&item.author===p.author&&item.parent===r.parent&&item.why===r.why&&item.who===r.who&&JSON.stringify(item.app)===JSON.stringify(r.app))
   if(!same)state.shelf.unshift(r)
   save();toShelf('mine');showMethod((same||r).id);toast(same?'这个版本已经分享过了':'已分享到本机共创社区');break
  }
  case 'note':{
   if(!data.text.trim())return toast('先写下笔记内容')
   p.notes??={};p.notes[currentItem()]={...itemData(),text:data.text.trim()};save();dialog.close()
   $('[data-act="note"]').innerHTML=icon('notebook-pen',16)+'查看笔记';toast('已保存到知识库');break
  }
  case 'listeningPrefs':p.pace=+data.pace;p.audio={gap:+data.gap,total:+data.total,repeat:+data.repeat,blind:!!data.blind};commit();break
  case 'labName':p.experiments??=[];p.experiments.unshift({...experiment(),name:data.name.trim()});commit();toast('已保存到下方的「我的实验」');break
  case 'task':{
   p.tasks??=[]
   const current=p.tasks.find(t=>t.id===f.dataset.id)
   if(current)Object.assign(current,data)
   else p.tasks.push({...data,done:false,id:Math.random().toString(36).slice(2)})
   dayOffset=Math.max(0,Math.min(6,Math.round((Date.parse(data.day)-Date.parse(today()))/86400000)))
   commit();toast('已保存到 '+data.day);break
  }
  case 'new':state.people.push({...student(data),welcome:false});changeStudent(state.people.length-1);break
  case 'prefs':Object.assign(p,data,{pace:+data.pace,welcome:false});commit();break
  case 'prompt':{
   const text=f.querySelector('input').value
   if(!/单词|词汇|听写|英语|数学|口算|算式|古诗|背诵|卡片|错题|练习|实验|图像|函数|课文/.test(text)){
    studio.clear();go('tablet','studio');studio.mount(text)
   }else if(onlineAI())askGPT(null,true)
   else promptToApp(text)
   break
  }
  case 'modify':onlineAI()&&!generated?askGPT(config(),true):promptToApp(f.querySelector('input').value,config());break
  case 'config':{
   const a=config()
   if(generated){
    const rows=materialRows()
    if(rows.some(row=>!row[0]||!row[1])||new Set(rows.map(row=>row[0])).size!==rows.length)return toast('请补全题目和答案，并检查重复题目。')
    a.deck=unique();p.decks[a.deck]={type:a.type,name:a.name,rows}
   }
   if(original){
    const {previous,...prior}=original
    Object.assign(original,a,{previous:prior})
   }else{
    p.welcome=false;p.apps.unshift(a)
    if(['words','math'].includes(a.type))delete p.pin
   }
   if(lesson?.mode==='create'){commit();toast('已保存到我的应用，下课后可以开始练习。');break}
   if(!original&&!front(p).includes(a)){save();go('tablet','apps');toast('已添加到我的应用');break}
   if(page==='commons'){save();go('tablet')}else commit()
   window.scrollTo(0,0);toast(original?'已保存，之前的学习记录仍在':'已添加到学习首页');break
  }
  case 'answer':if(data.word.trim())answer(data.word);break
  case 'import':{
   const type=f.elements.format.value
   const {rows}=extract(data.content,type)
   if(!rows.length)return toast('请按照示例补充题目和答案。')
   const id=editDeckID||Math.random().toString(36).slice(2)
   p.decks[id]={type,name:data.name,rows};libraryTab='mine';save();render();inspectDeck(id);break
  }
 }
})
dialog.addEventListener('click',e=>{
 if(e.target!==dialog||(!e.clientX&&!e.clientY))return
 const r=dialog.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
})
window.addEventListener('hashchange',route)
dialog.addEventListener('close',()=>{disposeRecording();document.body.append($('#toast'));if($('#voicePanel')||!session&&!playback)silence()})
window.addEventListener('pagehide',()=>{teacher.lock();disposeRecording();silence();stopFocus()})
document.addEventListener('keydown',e=>{
 if(isAdult()||lockReason())return
 if(e.key==='Escape'&&!dialog.open){dark=false;silence();stopFocus();if(device!=='tablet')render()}
 if(dialog.open||e.altKey||e.ctrlKey||e.metaKey||['TEXTAREA','INPUT','SELECT'].includes(e.target.tagName))return
 if(['bear','audio'].includes(device)&&session&&!session.end){
  const quiet=device==='bear'&&companion
  if(e.key===' '&&!e.repeat&&e.target.tagName!=='BUTTON'){e.preventDefault();handle(quiet?'focus':'play')}
  if(!quiet&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();handle(e.key==='ArrowLeft'?'prev':'forward')}
 }
 if(['tablet','watch'].includes(device)&&session&&!session.end){
  if(session.result!==null&&(e.key==='Enter'||e.key===' ')&&e.target.tagName!=='BUTTON'){e.preventDefault();next();return}
  if(session.result===null&&(device==='watch'||session.mode==='flip')){
   if(e.key===' '&&!session.reveal&&e.target.tagName!=='BUTTON'){e.preventDefault();handle('reveal');return}
   if(session.reveal&&['1','ArrowLeft'].includes(e.key)){e.preventDefault();answer(false);return}
   if(session.reveal&&['2','ArrowRight','Enter'].includes(e.key)&&e.target.tagName!=='BUTTON'){e.preventDefault();answer(true);return}
  }
 }
 if(device==='tablet'&&session&&session.result===null&&/^[1-4a-d]$/i.test(e.key)){
  const n=Number(e.key)||e.key.toLowerCase().charCodeAt(0)-96
  document.querySelectorAll('.answers button')[n-1]?.click()
 }
})
route()
syncRoom()
live?.start(updateFromHub,reason=>{connectionError=reason;render()})
setInterval(()=>{
 if(!refreshLesson()&&locked!==lockReason())render()
},500)
if(!live){
 let elapsed=0
 setInterval(()=>{
  if(document.hidden||isAdult()||lesson?.mode==='closed'||lockReason()||!demo&&!p.family)return
  accountTime(p,typeOfDevice(device),1)
  if(++elapsed%10===0||lockReason())save()
 },1000)
 window.addEventListener('pagehide',()=>{if(elapsed%10)save()})
}
setInterval(()=>syncRoom(),1600)
document.addEventListener('visibilitychange',()=>{if(!document.hidden){refreshLesson();syncRoom()}})
if(!live&&local&&(!demo||params.get('ai')==='1')){
 fetch('/api/status').then(r=>r.json()).then(status=>{
  canGenerate=status.enabled
  if(canGenerate)studio.refresh()
  const tools=$('.createTools')
  if(onlineAI()&&tools){
   tools.querySelector('.engine')?.replaceWith(Object.assign(document.createElement('small'),{className:'engine',textContent:'GPT-6.3 Astra'}))
   $('.sendNotice').textContent='创作要求会发送给 OpenAI。请勿填写个人信息。'
  }
 }).catch(()=>{})
}
}
