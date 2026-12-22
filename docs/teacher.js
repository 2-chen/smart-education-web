import {classNames,deviceNames,roomId,schoolNotices,bulletin,praiseChoices,addPraise,applyScheduleInput,sampleTimetable} from './campus.js'
import {extractWatchDeck,validateWatchDeck} from './watch-deck.js'
import {summarizeClassTiers,buildPersonalizedWatchDeck} from './variants.js'
import {verifyAccess} from './teacher-access.js'
import {unique} from './recipes.js?v=school2'
import {esc,icon,select} from './ui.js'
import {today} from './model.js?v=school2'
import {entries,report,exportReport} from './mistake-book.js?v=studio1'
import {roleAction} from './roles.js?v=campus1'
import {categories,decide,reasons,projectRisk,bandNames,ageBand,inspect} from './guardian.js'
import {mountStage} from './stage.js?v=guard1'
import {validateProject} from './program.js'

const pages={desk:['graduation-cap','教学工作台'],students:['users-round','我的班级'],insight:['chart-no-axes-column','学情分析'],tasks:['list-checks','作业与复练'],lesson:['monitor','课堂管理'],review:['layers','作品审核'],safe:['lock-keyhole','安全中心']}
const control=(id,html,cls='text',attrs='')=>`<button type="button" class="${cls}" data-teach="${id}" ${attrs}>${html}</button>`
const arrow=icon('chevron-right',16)
const cap=(title,more='')=>`<div class="tcCap"><h2>${title}</h2>${more}</div>`
const hint=message=>`<div class="tcEmpty">${message}</div>`
const rate=rows=>rows.length?Math.round(rows.filter(x=>x.ok).length*100/rows.length)+'%':'—'
const plural=n=>n+' 人'
const badge=(s,done=false)=>`<span class="tcBadge ${done?'muted':''}">${s}</span>`
const labelFor=(p,demo)=>demo?p.name:'学习码 '+p.playCode
const safeTopic=x=>x.external?(x.studio?'创作室练习':'个人练习'):x.skill
const taskName=t=>t.group?t.group.startsWith('cards-paper-')?'个人复练':t.title:t.name
const modes={closed:'专心听讲',english:'英语选义',dict:'英语听写',math:'数学练习',create:'创作室'}
const modeIcons=['lock-keyhole','languages','headphones','calculator','sparkles']
const emptyReview='学生在创作室提交作品后，会在这里等待你的审核。'
const itemState={pending:'等待审核',reported:'举报复核',approved:'已通过',returned:'已退回'}
export function metrics(p){
 const logs=p.logs.filter(x=>!x.sample),now=logs.filter(x=>x.day===today())
 const needs=entries(p).filter(x=>x.stage<2&&x.available)
 const tasks=[...(p.responses||[]).filter(x=>x.role==='teacher'),...(p.tasks||[]).filter(x=>x.from==='teacher')]
 return {p,logs,now,needs,tasks}
}
export function teacherDesk({state,person,demo,live,save,go,modal,dialog,toast,render,enter,tryLesson,reset}){
 let tab='desk',chosen=0,filter='waiting',dispose,sub='all',currentReview=null
 let nonce='',until=0
 function lock(){nonce='';until=0}
 function access(){
  if(demo||until>Date.now())return true
  nonce=unique().toUpperCase()
  modal('教师授权',`<p>在教师电脑打开 tools/teacher.command，展开「授权教学工作台」，输入本页核对码。请只在自己的设备上操作。</p>
   <div class="tcNonce">${nonce}</div><form id="tcAuth"><label>粘贴临时授权<input name="token" required autocomplete="off"></label>
   <small role="alert"></small><div class="actions"><button class="primary">验证并返回工作台</button></div></form>`)
  return false
 }
 const people=()=>demo?state.people:[person()]
 const chosenP=()=>people()[chosen]||people()[0]
 const visibleWorks=()=> (state.artworks||[]).filter(w=>w.status&&Object.hasOwn(itemState,w.status)&&people().some(p=>p.author===w.author))
 const waiting=()=>visibleWorks().filter(x=>['pending','reported'].includes(x.status))
 const label=p=>esc(labelFor(p,demo))
 function stop(){dispose?.();dispose=null}
 dialog.addEventListener('close',stop)
 function navigate(next){
  stop();dialog.close();tab=next;render()
  window.scrollTo(0,0)
 }
 function personSelect(){
  return `<select class="tcSelect" aria-label="选择学生" data-teacher-select="person">${select(Object.fromEntries(people().map((p,i)=>[i,labelFor(p,demo)])),String(chosen))}</select>`
 }
 function reviewList(rows,brief=false){
  return rows.map(w=>{
   const risk=projectRisk(w.project)
   const p=people().find(x=>x.author===w.author)
   return `<div class="tcLine"><span class="tcArt">${risk?icon('circle-alert'):esc(w.project.icon)}</span><div><b>${risk?'需要退回修改':esc(w.project.title)}</b><small>${label(p)} · ${itemState[w.status]}${w.reason?' · '+esc(reasons[w.reason]):''}</small></div>${control('look:'+w.id,['pending','reported'].includes(w.status)?'去审核':'查看',brief?'text':'soft')}</div>`
  }).join('')||hint(brief?'待审核作品已处理完。':emptyReview)
 }
 function taskList(rows){
  return rows.map(({p,t})=>`<div class="tcLine"><span class="tcIcon">${icon(t.done?'circle-check':'notebook-pen')}</span><div><b>${esc(taskName(t))}</b><small>${label(p)} · ${esc(t.day)}${t.group?' · '+esc(t.message):''}</small></div>${badge(t.done?'已完成':'待完成',t.done)}</div>`).join('')||hint('还没有布置任务。可以按知识点安排复练。')
 }
 function chart(data){
  const all=data.flatMap(m=>m.logs)
  const days=Array.from({length:7},(_,i)=>today(i-6))
  const counts=days.map(d=>all.filter(x=>x.day===d).length)
  const max=Math.max(1,...counts)
  return `<section class="tcPanel tcChart">${cap('近七天练习量','<small>单位 · 题次</small>')}
   <div class="tcBars">${days.map((d,i)=>`<div><div><i class="${i===6?'latest':''}" style="height:${counts[i]*79/max}%"><strong>${counts[i]}</strong></i></div><small>${i===6?'今天':d.slice(5).replace('-','/')}</small></div>`).join('')}</div></section>`
 }
 function topics(data,num=12){
  const count=new Map()
  for(const {needs} of data)for(const x of needs){
   if(sub!=='all'&&sub!==x.type)continue
   const title=safeTopic(x)
   count.set(title,1+(count.get(title)||0))
  }
  const rows=[...count].sort((a,b)=>b[1]-a[1]).slice(0,num)
  return rows.map(([title,n])=>`<div class="tcTopic"><span>${esc(title)}</span><b>${n} 题</b><div><i style="width:${100*n/rows[0][1]}%"></i></div></div>`).join('')||hint('这个范围暂时没有待复练题。')
 }
 function watchHotspots(data){
  const map=new Map()
  for(const {p} of data){
   for(const f of (p.watchFlags||[]).filter(x=>!x.resolved)){
    const key=f.row?.[0]||f.label
    if(!key)continue
    const cur=map.get(key)||{label:key,row:f.row,count:0,source:'手表标疑'}
    cur.count++;map.set(key,cur)
   }
  }
  if(!map.size){
   for(const {needs} of data){
    for(const x of needs){
     if(x.external||!x.row?.[0]||!x.row?.[1])continue
     const key=x.row[0]
     const cur=map.get(key)||{label:key,row:x.row,count:0,source:'高频错题'}
     cur.count++;map.set(key,cur)
    }
   }
  }
  return [...map.values()].sort((a,b)=>b.count-a.count).slice(0,5)
 }
 function hotspotDeck(list){
  const lines=['page|main|课前热身',...list.filter(x=>x.row?.[0]&&x.row?.[1]).map(x=>'ask|'+x.row[0]+'|'+x.row[1]+'|'+(x.row[2]||'课前重点回顾这道题。'))]
  return extractWatchDeck({title:'课前3分钟热点热身',lines})
 }
 function hotspotPanel(data){
  const list=watchHotspots(data)
  const tiers=summarizeClassTiers(data.map(m=>m.p),entries)
  const actions='<div class="tcActions">'+control('pushPersonalized',icon('sparkles',15)+'AI 分层靶向推表','primary')+(list.length?control('pushHotspots',icon('watch',15)+'推统一热身卡','soft'):'')+'</div>'
  const tierSummary=`<div class="tcLine"><span class="tcIcon">${icon('layers')}</span><div><b>千人千面分层过滤（免做已熟题）</b><small>靶向补弱 ${tiers.repair} 人 · 变式巩固 ${tiers.consolidate} 人 · 免做拔高 ${tiers.challenge} 人</small></div>${badge(tiers.total+' 人分层')}</div>`
  const body=list.map(h=>`<div class="tcLine"><span class="tcIcon">${icon('watch')}</span><div><b>${esc(h.label)}</b><small>${h.source} · ${h.count} 位同学卡壳 · 建议课前集中讲评</small></div>${badge(h.count+' 人')}</div>`).join('')||hint('同学们在手表上点击「留到平板」的卡壳题，会自动聚合到这里辅助精准讲评。')
  return `<section class="tcPanel">${cap('全班手表热点与 AI 分层推题',actions)}${tierSummary}${body}</section>`
 }
 function overview(data){
  const all=data.flatMap(m=>m.now),n=data.filter(m=>m.now.length).length
  const attention=data.filter(m=>m.needs.length).length
  const total=data.reduce((sum,x)=>sum+x.needs.length,0),t=waiting().length
  const nums=[['students','users-round','今日参与',n,' / '+data.length+' 人'],['insight','notebook-tabs','今日作答',all.length,' 题'],['insight','target','今日正确率',rate(all),''],['tasks','book-marked','待复练',total,' 题']]
  return `<div class="tcHero"><div><small>${demo?classNames[roomId(state)]:'当前学习空间'}　 /　 ${plural(data.length)}</small><h2>${t?t+' 份作品等待审核':attention?attention+' 位同学还有待复练的题目':'今天的教学安排'}</h2><p>${t?'检查内容和互动设计，再决定是否分享给同学。':attention?'根据每位同学的错题，安排一次有针对性的练习。':'可以布置课后小任务，开始记录学习进展。'}</p>
  ${control(t?'review':'tasks',t?'审核作品 '+arrow:'布置任务 '+arrow,'tcWhite')}${control('lesson','课堂管理 '+arrow,'tcGlass')}</div>
  <svg viewBox="0 0 400 190" aria-hidden="true"><circle cx="262" cy="96" r="89" fill="#ffe3ee" opacity=".21"/><circle cx="262" cy="96" r="110" stroke="#fff" stroke-opacity=".28" fill="none"/><path d="M0 193Q150 95 265 149T438 114V190" fill="#feafd3" opacity=".42"/><path d="M96 185Q220 110 394 170L405 192H96" fill="#f9c2e7" opacity=".52"/><path d="M251 139L267 20Q248 72 178 122Z" fill="#fff"/><path d="M264 135L278 56 318 124Z" fill="#ffd9ef"/><path d="M181 135L314 147 270 163 209 158Z" fill="#fff4f8"/><path d="M149 57l3 11 10 3-10 4-3 11-4-11-10-4 10-3zm179-34 3 8 8 2-8 3-3 8-3-8-8-3 8-2z" fill="#ffe6b6"/></svg></div>
  <div class="tcMetrics">${nums.map(([to,i,l,n,unit])=>control(to,`<span class="tcIcon">${icon(i,21)}</span><div><small>${l}</small><strong>${n}<em>${unit}</em></strong></div>`,'tcPanel')).join('')}</div>
  <div class="tcSplit">${chart(data)}<section class="tcPanel">${cap('需要关注的知识点',control('insight','全部 '+arrow))}${topics(data,4)}</section></div>
  ${hotspotPanel(data)}
  <div class="tcSplit"><section class="tcPanel">${cap('作品审核',control('review','全部 '+arrow))}${reviewList(waiting().slice(0,3),true)}</section>
  <section class="tcPanel">${cap('课后跟进',control('tasks','去布置 '+arrow))}<p>有 ${attention} 位同学需要复练。可为每位同学单独选择知识点，或为全班安排同一项任务。</p>${control('students','查看学生 '+arrow,'soft')}</section></div>`
 }
 function students(data){
  return `<section class="tcPanel">${cap('学生名单','<small>'+plural(data.length)+'</small>')}
   <div class="tcTable"><table><thead><tr><th>学生</th><th>今日作答</th><th>今日正确率</th><th>待复练</th><th>任务进度</th><th></th></tr></thead><tbody>
   ${data.map(({p,now,needs,tasks},i)=>`<tr><td>${label(p)}${live?'<small>'+state.devices.filter(d=>d.code===p.playCode).map(d=>deviceNames[d.device]).join(' · ')+'</small>':''}</td><td>${now.length} 题</td><td>${rate(now)}</td><td>${needs.length} 题</td><td>${tasks.filter(t=>t.done).length} / ${tasks.length}</td><td>${control('pick:'+i,'查看学情 '+arrow)}</td></tr>`).join('')}</tbody></table></div></section>`
 }
 function insight(data){
  const m=data[chosen]||data[0]
  return `<div class="tcSplit">${chart(data)}<section class="tcPanel">${cap('待复练题目','<select aria-label="学科" data-teacher-select="type">'+select({all:'全部学科',words:'英语',math:'数学',poem:'语文',cards:'记忆卡'},sub)+'</select>')}${topics(data,5)}</section></div>
  ${hotspotPanel(data)}
  <section class="tcPanel">${cap('个人学情',personSelect())}<p>${label(m.p)} 今天练了 ${m.now.length} 题，答对 ${m.now.filter(x=>x.ok).length} 题。累计还有 ${m.needs.length} 题待复练。</p>
  ${report(m.p,'teacher')?.overview||hint('还没有需要订正的题目。')}
  <div class="tcActions">${control('tasks','为这位同学布置任务','primary')}${control('tcPraise:2',icon('sparkles',15)+'发手表表扬：'+praiseChoices[2],'soft')}${!live&&m.needs.length?control('export','导出复练单','soft'):''}</div></section>`
 }
 let assignedTopics
 function tasks(data){
  const current=chosenP(),r=report(current,'teacher');assignedTopics=r?.groups
  return `<section class="tcPanel">${cap('布置任务',personSelect())}
   <div class="tcSplit"><section class="tcInset"><h3>错题复练</h3>
   ${r?`<form id="tcFeedback">${r.form}<button class="primary">布置给${label(current)}</button></form>`:hint('这位同学还没有待复练的题目。')}</section>
   <section class="tcInset"><h3>课后小任务</h3><form id="tcPlan"><label>选择对象<select name="target"><option value="one">${label(current)}</option>${demo?'<option value="all">全班同学</option>':''}</select></label>
   <label>建议内容<select name="choice">${select(['挑一道题，写出两种解法','用本单元的单词写一段对话','给同学讲一个今天学到的知识点'])}</select></label><button class="primary">加入今日计划</button></form></section></div>
  ${live?'':`<div class="tcActions">${control('visit:book','体验这位学生的错题本 '+arrow)}${control('visit:plan','体验学生计划 '+arrow)}</div>`}</section>
  <section class="tcPanel">${cap('任务进度','<small>当前班级 · 最新在前</small>')}${taskList(data.flatMap(({p,tasks})=>tasks.map(t=>({p,t}))).sort((a,b)=>b.t.day.localeCompare(a.t.day)))}</section>`
 }
 function lesson(){
  const active=state.classTry?.until>Date.now()?state.classTry:null
  const hasSched=state.schedule?.rows?.length
  const schedPanel=`<section class="tcPanel">${cap('自动课表锁表（免手动开关）',badge(hasSched?'已启用 ('+hasSched+' 节)':'未启用',!hasSched))}<p>下发班级课表后，到上课时间全班手表与非课堂设备自动暂停，下课铃响自动恢复；老师仍可随时手动覆盖或临时下课。</p><div class="tcActions">${control('applySampleSched',hasSched?'重新下发标准示例课表':'一键启用标准小学课表','soft')}${hasSched?control('clearSched','停用自动课表','text'):''}</div></section>`
  return `<section class="tcPanel">${cap('课堂活动',badge(active?live?'上课中':'模拟上课中':'课间',!active))}
  ${demo?`<p>${live?'所选活动将在本班已配对的平板上打开，其他学习设备同步暂停。课堂将在 10 分钟后自动结束。':'在演示班选择开放的活动。点击“体验学生课堂”可以查看当前限制，单次体验最长 10 分钟。'}</p>
   <div class="tcModes">${Object.entries(modes).map(([k,title],i)=>control('mode:'+k,icon(modeIcons[i],24)+title,active?.mode===k?'soft':'')).join('')}</div>
   <div class="tcActions">${active?(live?'':control('try','体验学生课堂 '+arrow,'primary'))+control('endClass',live?'结束课堂':'模拟下课','soft'):control('mode:closed',live?'开始上课':'模拟上课','primary')}</div>`:'<p>使用虚构班级模拟专心听讲、指定练习和自由创作。</p>'+control('demo','进入演示班','primary')}
  </section>${demo?schedPanel:''}${live?`<section class="tcPanel">${cap('已连接的设备',badge(state.devices.length+' 台'))}${state.devices.map(d=>'<div class="tcLine">'+label(people().find(p=>p.playCode===d.code))+' · '+deviceNames[d.device]+'</div>').join('')||hint('请在配对台添加学生设备。')}</section>`:`<section class="tcPanel">${cap('本机授权控制台',icon('lock-keyhole'))}<p>管理配对设备、发布课表和签发奖励，请在教师电脑打开项目里的 tools/teacher.command。教师预览不会向真实课堂发送指令。</p></section>`}`
 }
 function review(){
  const list=visibleWorks().filter(w=>filter==='waiting'?['pending','reported'].includes(w.status):filter==='all'||filter===w.status)
  return `<section class="tcPanel">${cap('创作室作品',badge(waiting().length+' 份待处理'))}<p>先试用，再核对所有页面的内容。重新提交的版本会重新审核。</p>
  <div class="tcActions">${Object.entries({waiting:'待处理',approved:'已通过',returned:'已退回',all:'全部'}).map(([k,v])=>control('filter:'+k,v,filter===k?'soft':'text')).join('')}</div>${reviewList(list)}</section>`
 }
 function safety(data){
  const stats=(demo?state:person()).protection||{}
  const list=Object.entries(categories).filter(([k])=>stats[k])
  return `<div class="tcSplit"><section class="tcPanel">${cap('保护记录',icon('lock-keyhole'))}
   <p>仅汇总拦截次数。孩子的求助、原始输入和对话不会出现在这里。</p>
   ${list.map(([k,v])=>`<div class="tcLine"><div>${v}</div><b>${stats[k]} 次</b></div>`).join('')||hint('目前没有拦截记录。')}
   ${control('clearCounts','清空保护统计','text')}</section><section class="tcPanel">${cap('举报复核')}${reviewList(waiting().filter(w=>w.status==='reported'),true)}</section></div>
   <section class="tcPanel">${cap('学段与创作权限')}
   <p>当前范围 · ${[...new Set(data.map(m=>bandNames[ageBand(m.p.grade)]))].join('、')}。学段来自本机年级设置。</p>
   <div class="tcLine"><div><b>学前陪同</b><small>使用本地范例和引导式修改，关闭联网创作、作品代码和送审。</small></div></div>
   <div class="tcLine"><div><b>低年级与未填年级</b><small>可以描述想法、改编范例和提交审核，隐藏代码编辑。</small></div></div>
   <div class="tcLine"><div><b>小学高年级和中学生</b><small>允许编辑受限指令，检查修改内容和运行时文本。作品分享前需要审核。</small></div></div>
   <p>试点时请使用虚构资料。当前为浏览器内角色预览，正式使用前需要接入学校身份和授权。</p></section>`
 }
 function view(){
  const data=people().map(metrics)
  const pending=waiting().length
  const day=new Intl.DateTimeFormat('zh-CN',{month:'long',day:'numeric',weekday:'long'}).format(new Date())
  return `<div class="teacherShell"><aside class="tcRail"><div class="tcBrand"><img src="brand/marks/sail.svg" alt=""><b>SAIL</b><span>教师端</span></div>
  <div class="tcNav">${Object.entries(pages).map(([k,[i,text]])=>control(k,icon(i,19)+text+(k==='review'&&pending?'<em>'+pending+'</em>':''),k===tab?'current':'',tab===k?'aria-current="page"':'')).join('')}</div>
  <div class="tcExit">${live?'':control('parent','家长端')+control('school','学校端')+control('home',icon('arrow-left',17)+'返回学生端')}${live?'':demo?control('reset','重置演示班')+control('leave','退出演示'):control('authorize',until>Date.now()?'结束教师授权':'教师授权')+control('demo','打开演示班')}</div></aside>
  <div class="tcDesk"><div class="tcTop"><div>${icon('users-round',18)} ${demo?classNames[roomId(state)]:'当前学习空间'} <span>${demo?'虚构演示班':'本机预览'}</span></div><div>${day}<b>师</b></div></div>
  <div class="tcBody"><div class="tcTitle"><h1>${pages[tab][1]}</h1>${live?badge(state.devices.length+' 台设备在线'):demo?control('visit:studio',icon('sparkles',16)+'体验学生创作','soft'):control('demo','体验 12 人演示班 '+arrow,'primary')}</div>
  ${schoolNotices(state).slice(0,1).map(n=>'<div class="cpNotice"><b>'+bulletin[n.topic][0]+'</b>'+bulletin[n.topic][1]+'</div>').join('')}
  ${!live&&demo&&state.demoDay!==today()?'<div class="tcDayNote">这是上次的演示进度。重置演示班可以生成今天的数据。'+control('reset','重置演示班','text')+'</div>':''}
  ${!demo?'<p class="tcIntro">当前学生的任务和作品审核需要教师授权。使用演示班可以直接体验完整流程。</p>':''}
  ${({desk:overview,students,insight,tasks,lesson,review,safe:safety})[tab](data)}</div></div></div>`
 }
 function look(item){
  stop()
  currentReview=item.id
  const risk=projectRisk(item.project)
  const active=['pending','reported'].includes(item.status)
  const fields=`<label>退回原因<select id="tcReason">${select(reasons,item.reason||'other')}</select></label>`
  modal('作品审核',`<div class="tcReview"><b>${risk?'需要修改的作品':esc(item.project.title)}</b>　${badge(itemState[item.status])}
  ${risk?'<p>作品已被本机规则拦截。请退回修改。</p>':'<div class="runBox"></div><details><summary>核对所有页面与台词</summary><pre>'+esc(item.project.lines.join('\n'))+'</pre></details>'}
  ${active?fields+'<div class="actions">'+control('return','退回修改','soft')+(risk?'':control('approve','审核通过','primary'))+'</div>':item.status==='approved'?'<div class="actions">'+(extractWatchDeck(item.project)?control('pushArt:'+item.id,icon('watch',15)+'推送到全班手表','primary'):'')+control('recall','撤下并复核','soft')+'</div>':''}</div>`)
  if(!risk){
   try{dispose=mountStage(dialog.querySelector('.runBox'),item.project,'tablet',null,({kind})=>{
    if(kind==='hold'){stop();dialog.querySelector('[data-teach=approve]')?.remove();toast('运行内容未通过检查，请退回修改。')}
    else if(kind==='speak')toast('审核预览已静音，请核对下方台词。')
   })}catch{dialog.querySelector('[data-teach=approve]')?.remove();toast('预览未成功，请退回修改。')}
  }
 }
 async function act(action){
  const [cmd,arg]=action.split(':')
  if(Object.hasOwn(pages,cmd)){
   if(cmd==='review')filter='waiting'
   if(cmd==='desk')sub='all'
   return navigate(cmd)
  }
  if(live&&['mode','endClass','clearNow'].includes(cmd)){
   try{
    await live.send(cmd==='clearNow'?{type:'clear'}:{type:'class',mode:cmd==='endClass'?'end':arg})
    dialog.close();render();toast(cmd==='clearNow'?'已清空统计。':'课堂状态已同步。')
   }catch(err){toast(err.message)}
   return
  }
  if(['school','parent'].includes(cmd))return go('tablet',cmd)
  if(live&&['try','reset','doReset','visit','demo','leave','home','authorize','export'].includes(cmd))return
  if(cmd==='authorize'){if(until>Date.now()){lock();render()}else access();return}
  if(['return','recall','approve','clearCounts','clearNow','export'].includes(cmd)&&!access())return
  if(cmd==='home')return go('tablet')
  if(cmd==='demo'||cmd==='leave'){location.href=cmd==='demo'?'?demo=1&v=campus1#teacher':'?v=campus1#teacher';return}
  if(cmd==='reset')return modal('重置演示班？','<p>只会重新创建虚构班级，清除该演示班的操作记录。原学习空间不会改变。</p>'+control('doReset','确认重置','primary'))
  if(cmd==='doReset'&&demo)return reset()
  if(cmd==='visit')return enter(chosenP(),arg)
  if(cmd==='pick'){chosen=Number(arg);return navigate('insight')}
  if(cmd==='export'){
   const p=chosenP(),r=report(p,'teacher')
   if(r){exportReport(p,r);save();toast('已导出复练单。')}
   return
  }
  if(cmd==='tcPraise'){
   const p=chosenP(),choice=Number(arg)
   try{
    if(live){const msg=await live.send({type:'praise',code:p.playCode,choice});render();toast(msg||'表扬已发送到学生手表。')}
    else{const msg=addPraise(p,'teacher',choice);save();render();toast(msg)}
   }catch(e){toast(e.message)}
   return
  }
  if(cmd==='pushPersonalized'){
   try{
    if(live){const msg=await live.send({type:'tcPushPersonalized'});render();toast(msg||'已完成全班分层推表。')}
    else{
     const spots=watchHotspots(people().map(metrics))
     const tiers={repair:0,consolidate:0,challenge:0}
     for(const kid of people()){
      const built=buildPersonalizedWatchDeck(kid,entries(kid),spots)
      const valid=validateWatchDeck(built,inspect)
      kid.watchDeck={...valid,fromTeacher:true,tier:built.tier,updatedAt:Date.now()}
      tiers[built.tier]=(tiers[built.tier]||0)+1
     }
     save();render()
     toast('已分层推送全班手表（补弱 '+tiers.repair+' 人 · 巩固 '+tiers.consolidate+' 人 · 拔高 '+tiers.challenge+' 人）')
    }
   }catch(e){toast(e.message)}
   return
  }
  if(cmd==='pushHotspots'){
   const deck=hotspotDeck(watchHotspots(people().map(metrics)))
   if(!deck)return toast('当前还没有可下发的热点题。')
   try{
    if(live){const msg=await live.send({type:'tcPushDeck',title:deck.title,cards:deck.cards});render();toast(msg||'已下发到全班手表。')}
    else{const valid=validateWatchDeck(deck,inspect);for(const kid of people())kid.watchDeck={...valid,fromTeacher:true,updatedAt:Date.now()};save();render();toast('已将《'+valid.title+'》同步到全班手表。')}
   }catch(e){toast(e.message)}
   return
  }
  if(cmd==='pushArt'){
   const w=visibleWorks().find(x=>x.id===arg&&x.status==='approved')
   if(!w)return
   const deck=extractWatchDeck(w.project)
   if(!deck)return toast('该作品没有问答卡片，无法推送到手表。')
   try{
    if(live){const msg=await live.send({type:'tcPushDeck',artworkId:w.id});dialog.close();render();toast(msg||'已推送到全班手表。')}
    else{const valid=validateWatchDeck(deck,inspect);for(const kid of people())kid.watchDeck={...valid,fromTeacher:true,updatedAt:Date.now()};save();dialog.close();render();toast('已将《'+valid.title+'》推送到全班手表。')}
   }catch(e){toast(e.message)}
   return
  }
  if(cmd==='applySampleSched'||cmd==='clearSched'){
   const text=cmd==='applySampleSched'?sampleTimetable:''
   try{
    if(live){const msg=await live.send({type:'tcSchedule',text});render();toast(msg||'班级课表已更新。')}
    else{if(text)state.schedule=applyScheduleInput(text);else delete state.schedule;save();render();toast(text?'已启用标准小学课表。':'已停用自动课表。')}
   }catch(e){toast(e.message)}
   return
  }
  if(cmd==='filter'){filter=arg;return render()}
  if(cmd==='look'){const w=visibleWorks().find(w=>w.id===arg);if(w)look(w);return}
  if(['approve','return','recall'].includes(cmd)){
   const w=visibleWorks().find(w=>w.id===currentReview)
   if(!w||!dialog.open)return
   try{
    if(cmd==='approve')validateProject(w.project)
    const action=cmd==='recall'?'report':cmd,reason=dialog.querySelector('#tcReason')?.value
    if(live)await live.send({type:'review',id:w.id,action,reason})
    else decide(w,action,reason)
    save();stop();dialog.close();render()
    toast(cmd==='approve'?'已通过，同学可以在共创社区查看。':cmd==='return'?'已退回，学生可以修改后再提交。':'已撤下，等待复核。')
   }catch(e){toast(e.message)}
   return
  }
  if(cmd==='clearCounts')return modal('清空保护统计？','<p>会清除当前环境的汇总次数，保留作品和审核状态。</p>'+control('clearNow','确认清空','primary'))
  if(cmd==='clearNow'){(demo?state:person()).protection={};save();dialog.close();render();return}
  if(!demo)return
  if(cmd==='try'){if(state.classTry?.until>Date.now())return tryLesson();render();return toast('模拟课堂已结束。')}
  if(cmd==='mode'&&Object.hasOwn(modes,arg)){
   state.classTry={subject:'演示课堂',mode:arg,until:Date.now()+600000,revision:Date.now()}
   save();render();toast('已切换为「'+modes[arg]+'」。点击体验学生课堂查看。')
  }
  if(cmd==='endClass'){delete state.classTry;save();render();toast('模拟课堂已结束。')}
 }
 async function submit(id,data){
  if(id==='tcAuth'){
   const challenge=nonce
   let expiry=0
   try{expiry=await verifyAccess(data.token,challenge)}catch{}
   const el=dialog.querySelector('#tcAuth small')
   if(!el||!dialog.open||!challenge||nonce!==challenge)return
   if(!expiry){el.textContent='授权无效或已过期，请核对本页核对码并重新签发。';return}
   until=expiry;nonce='';dialog.close();render();toast('授权成功，请再次确认操作。离开教师端后授权结束。');return
  }
  if(!access())return
  const p=chosenP()
  try{
   if(live){
    const topic=assignedTopics?.[Number(data.group?.slice(5))]
    const message=await live.send({type:id,code:p.playCode,choice:data.choice,target:data.target,group:data.group,topic})
    render();toast(message||'任务已同步到学生端。');return
   }
   if(id==='tcFeedback'){
    const r=report(p,'teacher'),group=r?.groups[Number(data.group.slice(5))]
    if(p.responses?.some(t=>t.role==='teacher'&&t.group===group&&!t.done))return toast('这个知识点已有待完成的复练。')
    roleAction(p,'teacher','roleFeedback',data);save();render();toast('已加入这位学生的错题本。')
   }
   if(id==='tcPlan'){
    const targets=data.target==='all'&&demo?people():[p]
    let added=0
    for(const kid of targets){
     const count=kid.tasks?.length||0
     roleAction(kid,'teacher','rolePlan',data)
     if(kid.tasks.length>count)added++
    }
    save();render();toast(added?'已为 '+added+' 位同学加入今日计划。':'今日已安排这项任务。')
   }
  }catch(e){toast(e.message)}
 }
 function change(type,v){
  if(type==='person')chosen=Number(v)
  if(type==='type')sub=v
  render()
 }
 return {view,act,submit,change,stop,lock,focus(){chosen=Math.max(0,people().indexOf(person()))}}
}
