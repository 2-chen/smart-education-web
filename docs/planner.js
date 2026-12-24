import {btn,ib,icon,esc,select,head,empty} from './ui.js'
import {periods,today,reviewSchedule,types,count,modeLabel,dateDiff,logs,mistakes} from './model.js?v=school2'
const days=['日','一','二','三','四','五','六']
export const due=(p,a,offset=0)=>reviewSchedule(p,a).filter(r=>r.due<=offset)
const dayName=d=>['今天','明天','后天'][d]||'周'+days[new Date(today(d)+'T12:00').getDay()]
const percentage=(n,d)=>d?Math.round(n/d*100)+'%':'—'
export const when=n=>n<=0?'今天':n===1?'明天':n+' 天后'
export function taskForm(p,offset,task){
 return `<form id="task" data-id="${task?.id||''}">
 <label>学习目标<input name="name" maxlength="36" required placeholder="例如，背熟《春晓》" value="${esc(task?.name||'')}"></label>
 <div class="fields"><label>日期<input type="date" name="day" min="${today()}" required value="${task?.day||today(offset)}"></label>
 <label>安排在<select name="period">${select(periods,task?.period||'any')}</select></label></div>
 <label>关联应用<select name="app">${select({'':'独立任务',...Object.fromEntries(p.apps.map(a=>[a.id,a.name]))},task?.app||'')}</select></label>
 <div class="actions">${task?btn('dropTask:'+task.id,'删除任务','danger'):''}<button class="primary">保存任务</button></div></form>`
}
function timeline(p,d){
 const day=today(d),tasks=(p.tasks||[]).filter(t=>t.day===day)
 const todayTasks=p.apps.map(a=>{
  const n=d?0:count(p,a), t=types[a.type],done=a.goal<=n
  const dueList=due(p,a,d)
  return {period:a.period||'any',html:`<div class="row"><div class="tile ${a.type}">${icon(done?'check':t.icon,22)}</div><div class="grow">
   <b>${esc(a.name)}</b><small>${t.modes[a.mode]} · 每天 ${a.goal} ${t.unit}${d?'':' · 已练 '+n+' '+t.unit}</small>
   ${d?'':`<div class="track"><span style="width:${Math.min(100,n/a.goal*100)}%"></span></div>`}</div>
   ${dueList.length?btn('review:'+a.id,'待复习 '+dueList.length,'text'):''}
   ${d?btn('edit:'+a.id,'调整','soft'):btn('study:'+a.id,done?'加练':n?'继续':'开始','soft')}</div>`}
 })
 tasks.forEach(t=>todayTasks.push({period:t.period,html:`<div class="row">
 ${ib('toggleTask:'+t.id,t.done?'circle-check':'circle-plus',t.done?'撤销完成':'标记完成','soft')}
 <div class="grow"><b class="${t.done?'crossed':''}">${esc(t.name)}</b><small>${t.done?'已完成':'个人任务'}</small></div>
 ${p.apps.some(a=>a.id===t.app)?btn('study:'+t.app,'去学习','text'):''}
 ${ib('editTask:'+t.id,'pen-line','编辑任务','plain')}</div>`}))
 return Object.entries(periods).map(([key,period])=>{
  const html=todayTasks.filter(t=>t.period===key).map(t=>t.html).join('')
  return html?`<div class="period">${period}</div>`+html:''
 }).join('')
}
export function plan(p,d){
 const n=p.apps.reduce((sum,a)=>sum+due(p,a).length,0)
 const upcoming=(p.tasks||[]).filter(t=>!t.done&&t.day!==today(d)).sort((a,b)=>a.day.localeCompare(b.day))
 return head('学习计划','<div class="intakeTools">'+btn('page:schedule','课程表','soft')+btn('task',icon('plus')+'添加任务','primary')+'</div>')+
 `<div class="week">${Array.from({length:7},(_,i)=>btn('date:'+i,`<span>${dayName(i)}</span><b>${+today(i).slice(8)}</b>${(p.tasks||[]).some(t=>t.day===today(i)&&!t.done)?'<i></i>':''}`,i===d?'current':'')).join('')}</div>
 <div class="split"><div class="panel">
 <div class="title"><h2>${dayName(d)}的安排</h2>${btn('quick','只练 5 题'+icon('arrow-right',16),'text')}</div>
 ${timeline(p,d)||'<p>还没有安排，可以添加一个学习任务。</p>'}</div>
 <aside><section class="panel"><h2>${icon('calendar-check',22)}复习日历</h2>
 <p>今天有 <b>${n}</b> 道题可以复习。当天答错的题优先重练。</p>
 ${p.apps.map(a=>`<div class="row"><div class="grow">${esc(a.name)}<small>${due(p,a).length} 道到期</small></div>${btn('review:'+a.id,'查看','soft')}</div>`).join('')}</section>
 <section class="panel"><h2>其他待办</h2>${upcoming.map(t=>`<div class="row"><div class="grow">${esc(t.name)}<small>${t.day}${t.day<today()?' · 可重新安排':''}</small></div>${ib('editTask:'+t.id,'pen-line','编辑任务','plain')}</div>`).join('')||'<p>暂时没有其他待办。</p>'}</section></aside></div>`
}
export function reviewBody(p,a){
 const items=reviewSchedule(p,a),n=items.filter(i=>i.due<=0).length
 return `<p>当天答错的题会回到复习列表。连续答对后，复习间隔逐步延长到 1、3、7、14 和 30 天。一天最多延长一次。</p>
 ${n?btn('due:'+a.id,'复习今天的 '+n+' 题','primary'):items.length?btn('revisit:'+a.id,'提前复习','soft'):btn('study:'+a.id,'开始练习','primary')}
 ${items.map(i=>`<div class="row"><div class="grow"><b>${esc(i.row[0])}</b><small>${esc(i.row[1])}</small></div><small>${when(i.due)}${!i.streak?' · 答错':''}</small></div>`).join('')}`
}
function metrics(list){
 const good=list.filter(l=>l.ok).length,errors=list.length-good
 return {good,errors,rate:percentage(good,list.length),n:list.length}
}
export function advice(p){
 if(!p.apps.length)return ['选择教材，或用自己的资料创建第一个练习。','books','选择教材']
 const pending=p.apps.map(a=>({a,wrong:mistakes(p,a).length,due:due(p,a).length,left:Math.max(0,a.goal-count(p,a))})).sort((a,b)=>b.wrong-a.wrong||b.due-a.due||b.left-a.left)[0]
 const {a,wrong,due:n,left}=pending
 const name=esc(a.name)
 if(wrong)return [name+'有 '+wrong+' 道错题还没答对，先把这几题练一遍。','retry:'+a.id,'重练错题']
 if(n)return [name+'有 '+n+' 道题到了复习时间。','due:'+a.id,'开始复习']
 if(left)return [name+'今天还剩 '+left+' 题，接着上次的进度练习。','study:'+a.id,'继续学习']
 return ['今天的练习目标都完成了。可以看看笔记，准备明天的内容。','notesTab','回顾笔记']
}
function bars(list){
 const series=Array.from({length:7},(_,i)=>{
  const day=today(i-6)
  return {label:day.slice(5).replace('-','/'),...metrics(list.filter(l=>l.day===day))}
 })
 const peak=Math.max(1,...series.map(x=>x.n))
 return `<div class="chart">${series.map(x=>`<div aria-label="${x.label} 答对 ${x.good} 题，答错 ${x.errors} 题">
 <b>${x.n||''}</b><div class="barStack" style="height:${Math.max(2,x.n/peak*112)}px">
 <i style="height:${x.n?x.errors/x.n*100:0}%"></i><i style="height:${x.n?x.good/x.n*100:0}%"></i></div><small>${x.label}</small></div>`).join('')}</div>`
}
export function stats(p,filter='all'){
 const completed=p.logs.filter(l=>!l.partial)
 const all=completed.filter(l=>filter==='all'||filter==='wrong'&&!l.ok||l.id===filter).reverse()
 const list=completed.filter(l=>l.day===today())
 const [tip,action,label]=advice(p)
 const focus=(p.focus||[]).filter(s=>s.day===today()).reduce((sum,s)=>sum+s.minutes,0)
 const {n,rate,good}=metrics(list)
 return head('学习记录',btn('exportCSV',icon('download',17)+'导出记录','soft'))+
 `<div class="panel stats">${[['今日答题',n],['答对',good],['正确率',rate],['听练题数',(p.listens||[]).filter(l=>l.day===today()).length],['专注分钟',focus]].map(([k,v])=>`<div>${k}<strong>${v}</strong></div>`).join('')}</div>
 <div class="split"><section class="panel"><div class="title"><h2>近七天练习</h2><small class="legend"><i></i>答对<i></i>答错</small></div>${bars(completed)}</section>
 <div class="panel recommend"><h2>${icon('lightbulb')}下一步建议</h2><p>${tip}</p>${btn(action,label+icon('arrow-right',16),'primary')}</div></div>
 <div class="panel"><div class="title"><h2>各项练习</h2>${btn('page:plan','学习计划'+icon('chevron-right',15),'text')}</div>
 ${p.apps.map(a=>{
  const {n,rate}=metrics(logs(p,a)),items=reviewSchedule(p,a)
  return `<div class="row"><div class="tile ${a.type}">${icon(types[a.type].icon)}</div><div class="grow"><b>${esc(a.name)}</b><small>共练 ${n} 题 · 正确率 ${rate} · ${items.filter(i=>i.streak>=3).length} 题已连续答对三天以上</small></div>${btn('mistakes:'+a.id,'错题 '+mistakes(p,a).length,'text')}${btn('review:'+a.id,'复习安排','soft')}</div>`
 }).join('')}</div>
 <div class="panel"><div class="title"><h2>答题明细</h2><select id="filter" aria-label="筛选记录">${select({'all':'全部记录',wrong:'答错的题',...Object.fromEntries(p.apps.map(a=>[a.id,a.name]))},filter)}</select></div>
 ${all.slice(0,100).map(l=>`<div class="row"><span class="${l.ok?'good':'bad'}">${icon(l.ok?'circle-check':'rotate-ccw')}</span><div class="grow"><b>${esc(l.row[0])}　${esc(l.row[1])}</b><small>${esc(l.name)} · ${modeLabel(l.mode)}${l.sample?' · 示例':''}${l.usedHint?' · 用过提示':''}</small></div><small>${l.day}</small></div>`).join('')||'<p>这里暂时没有记录。</p>'}
 ${all.length>100?'<p>已展示最近 100 条。导出可查看完整记录。</p>':''}</div>`
}
export function csv(p){
 const quote=v=>'"'+String(v).replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"'
 return '\ufeff'+[['日期','练习','方式','题目','答案','结果','来源'],...p.logs.map(l=>[l.day,l.name,modeLabel(l.mode),l.row[0],l.row[1],l.ok?'正确':'复习',l.sample?'示例':'个人'])].map(cols=>cols.map(quote).join(',')).join('\r\n')
}
