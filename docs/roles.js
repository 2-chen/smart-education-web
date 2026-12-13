import {btn,esc,icon,select} from './ui.js'
import {entries,report,receive} from './mistake-book.js?v=studio1'
import {today} from './model.js?v=school2'
import {unique} from './recipes.js?v=school2'

const plans={
 teacher:['挑一道题，写出两种解法','用本单元的单词写一段对话','给同学讲一个今天学到的知识点'],
 parent:['一起读五分钟英语','请孩子讲一道今天的题','放下屏幕，听一段小帆跟读']
}
export function roleLinks(active){
 return '<div class="roleNav">'+Object.entries({home:'学生首页',teacher:'教师工作台',parent:'家长端',school:'学校端'}).map(([key,label])=>btn('page:'+key,label,active===key?'soft':'text')).join('')+'</div>'
}
const metric=(value,label)=>'<div><small>'+label+'</small><strong>'+value+'</strong></div>'
export function roleView(p,role,local){
 const teacher=role==='teacher',day=today(),logs=p.logs.filter(x=>!x.sample&&x.day===day)
 const items=entries(p),pending=items.filter(x=>x.stage<2),r=report(p,role)
 const recent=p.responses?.find(x=>x.role===role)
 const minutes=(p.focus||[]).filter(x=>x.day===day).reduce((n,x)=>n+x.minutes,0)
 const heard=(p.listens||[]).filter(x=>x.day===day).length
 const task=p.tasks?.find(t=>t.day===day&&t.from===role)
 const label=teacher?'教师':'家长'
 return `<div class="rolePage"><div class="studioHead"><div><div class="date">SAIL · ${label}预览</div><h1>${teacher?'学习与复练':'今天的陪伴'}</h1></div>${roleLinks(role)}</div>
 <p>当前学习空间 · 学习码 ${esc(p.playCode)} · ${day}　仅在本机预览，操作会写入当前学生的记录。</p>
 <div class="roleMetrics">${metric(logs.length,'今日作答')}${teacher?metric(logs.length?Math.round(100*logs.filter(x=>x.ok).length/logs.length)+'%':'—','今日正确率')+metric(pending.length,'待订正与巩固')+metric(items.length-pending.length,'累计掌握错题'):metric(minutes+' 分钟','今日安静陪学')+metric(heard,'今日听练')+metric(pending.length,'还需巩固')}</div>
 <div class="roleGrid"><section class="panel"><h2>${icon('book-open-text')}${teacher?'按知识点布置复练':'和孩子一起回顾'}</h2>
 ${r?r.overview+`<form id="roleFeedback">${r.form}<div class="actions">${btn('book-preview:'+role,'预览与导出','text')}<button class="primary">${teacher?'加入学生复练':'记录陪练反馈'}</button></div></form>`:
 `<p>${logs.length?'目前没有待订正的知识点。':'学生完成练习后，这里会显示需要巩固的知识点。'}</p>${btn('page:apps','查看学习应用','soft')}`}
 ${recent?'<p>最近回执 · '+esc(recent.day)+'　'+esc(recent.message)+'</p>':''}
 ${btn('page:book','查看学生错题本 '+icon('arrow-right',16),'text')}</section>
 <aside><section class="panel"><h2>${icon('calendar-check')}今天的小任务</h2><form id="rolePlan">
 <label>${teacher?'课后建议':'适合在家做的事'}<select name="choice">${select({...plans[role]})}</select></label><button class="primary">加入今日计划</button></form>
 ${task?'<p>'+esc(task.name)+(task.done?' · 已完成':' · 待完成')+'</p>':''}${btn('page:plan','查看学生计划 '+icon('arrow-right',16),'text')}</section>
 <section class="panel"><h2>${teacher?'课堂管理':'听听小帆的声音'}</h2>
 ${teacher?`<p>${local?'使用本机教师启动器打开授权控制台，可管理课堂开关和奖励。':'课堂开关和时长奖励由本机授权教师控制台管理。'}</p>${btn('page:schedule','查看课程表','soft')}`:
 `<p>选一种孩子喜欢的声音，试试不看屏幕的英语跟读。</p>${btn('device:bear','打开玩偶音响','soft')}`}</section></aside></div></div>`
}
export function roleAction(p,role,action,data){
 if(!Object.hasOwn(plans,role)||!['0','1','2'].includes(data.choice))throw Error('请选择有效的建议。')
 if(action==='rolePlan'){
  const name=(role==='teacher'?'老师':'家长')+' · '+plans[role][data.choice]
  p.tasks??=[]
  if(p.tasks.some(t=>t.day===today()&&t.name===name))return '今天已经安排了这项任务。'
  p.tasks.unshift({name,day:today(),period:'any',done:false,id:unique(),from:role})
  return '已加入当前学生的今日计划。'
 }
 const r=report(p,role)
 if(!r||!/^topic\d+$/.test(data.group)||!r.groups[+data.group.slice(5)])throw Error('请重新选择知识点。')
 p.sent=[{id:r.id,groups:r.groups,role},...p.sent||[]].slice(0,50)
 receive(p,{id:r.id,group:data.group,choice:data.choice})
 return '已写入当前学生的错题本。'
}
