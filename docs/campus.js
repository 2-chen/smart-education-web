import {today} from './model.js?v=school2'
import {entries} from './mistake-book.js?v=studio1'
import {roleAction} from './roles.js?v=campus1'
import {unique} from './recipes.js?v=school2'
import {current as currentBell,lessons as dayLessons,parseSchedule,normalize as normalizeSchedule} from './bell.js?v=school2'

export const deviceNames={tablet:'学习平板',watch:'学习手表',audio:'学习耳机',bear:'玩偶音响'}
export const classNames={c3:'五年级三班',c2:'五年级二班'}
export const bulletin=[
 ['英语听练日','请用耳机或玩偶音响完成一次英语跟读，结束后和家人分享一句新学的表达。'],
 ['数学实践周','和家人一起记录一次购物清单，试着用小数乘法计算总价。'],
 ['课间护眼提醒','课间请放下屏幕，到窗边看看远处，活动身体。'],
 ['创作分享会','选一个自己的作品，准备讲一讲你想解决什么问题、怎样实现它。']
]
export const praiseChoices=['讲得真清楚！','为你点赞！','认真思考的样子很棒！','继续保持这份好奇心！']
export const pactChoices=['先完成 3 道复习题再休息','今天主动讲 1 道题给家人听','安静专注学习 10 分钟']
export const timeRequestChoices=['想把当前错题订正完（申请 +10 分钟）','想把创作室小工具改完（申请 +10 分钟）']
export function setPact(p,choice){
 if(!Number.isInteger(choice)||!pactChoices[choice])throw Error('请选择有效的学习微契约。')
 if(p.pact?.day===today()&&p.pact.done)return '今天的微契约已经守约完成啦！'
 p.pact={day:today(),choice,label:pactChoices[choice],done:false,rewarded:false}
 checkPactProgress(p)
 return '今日自主微契约已立下：'+pactChoices[choice]
}
export function checkPactProgress(p,awardFn){
 if(!p.pact||p.pact.day!==today()||p.pact.done)return false
 const day=today()
 const ok=p.pact.choice===0?(p.logs||[]).filter(x=>!x.sample&&x.day===day).length>=3
  :p.pact.choice===1?(p.teachLogs||[]).filter(x=>x.day===day).length>=1
  :(p.focus||[]).filter(x=>x.day===day).reduce((s,x)=>s+(x.minutes||0),0)>=10
 if(!ok)return false
 p.pact.done=true
 if(!p.pact.rewarded&&awardFn){p.pact.rewarded=true;awardFn(p,8)}
 return true
}
export function requestExtraTime(p,choice){
 if(!Number.isInteger(choice)||!timeRequestChoices[choice])throw Error('请选择有效的申请理由。')
 if(p.timeRequest?.day===today())throw Error('今天已经发起过一次延时申请啦，明天再商量吧。')
 p.timeRequest={id:unique(),day:today(),choice,reason:timeRequestChoices[choice],status:'pending'}
 return '已向家长发送礼貌加时申请，请耐心等待回复。'
}
export function addPraise(p,role,choice,teachId){
 if(!['parent','teacher'].includes(role)||!Number.isInteger(choice)||!praiseChoices[choice])throw Error('请选择有效的鼓励短语。')
 p.praises??=[]
 p.praises.unshift({id:unique(),from:role,text:praiseChoices[choice],day:today(),at:Date.now(),seen:false})
 p.praises=p.praises.slice(0,20)
 if(teachId){
  const item=p.teachLogs?.find(x=>x.id===teachId)
  if(item)item.praised=true
 }
 return '鼓励已送到孩子的手表和学习端。'
}
export function studentAckNotice(state,p,id){
 const note=schoolNotices(state).find(x=>x.id===id)
 if(!note)throw Error('通知已撤回。')
 p.ack??=[]
 if(!p.ack.includes(note.id)){p.ack=[note.id,...p.ack].slice(0,30);note.receipts++}
 return '通知回执已确认。'
}
export const defaultLimits={screen:45,sound:60,bed:'',wake:'',games:true,create:true}
export const limits=p=>({...defaultLimits,...p.family})
export const usage=p=>p.usage?.day===today()?p.usage:{day:today(),screen:0,sound:0}
export const typeOfDevice=id=>['bear','audio'].includes(id)?'sound':'screen'
export const roomId=state=>state.classId||'c3'
export const policy=state=>state.campus?.policy||{}
export const schoolNotices=state=>(state.campus?.news||[]).filter(n=>n.to==='all'||n.to===roomId(state))
export function effective(state,p){
 const family=limits(p),school=policy(state)
 const extra=p.timeRequest?.day===today()&&p.timeRequest.status==='approved'?10:0
 return {...family,screen:Math.min(family.screen+extra,school.screen??120),games:family.games&&school.games!==false,create:family.create&&school.create!==false}
}
export const sampleTimetable='时间,周一,周二,周三,周四,周五\n08:10-08:50,英语,数学,语文,英语,数学\n09:00-09:40,数学,英语,科学,语文,音乐'
export function activeClassLesson(state,p,now=new Date()){
 const d=now instanceof Date?now:new Date(now),ts=d.getTime()
 if(state?.classTry?.until>ts)return state.classTry
 if(state?.tempBreakUntil>ts)return null
 const sched=state?.schedule||state?.campus?.schedule||p?.schedule
 const period=sched?currentBell(sched,d):null
 return period?{subject:period.subject,mode:'closed',until:period.until,scheduled:true}:null
}
export function nextClassWindow(state,p,now=new Date()){
 const d=now instanceof Date?now:new Date(now)
 if(state?.tempBreakUntil>d.getTime())return null
 const sched=state?.schedule||state?.campus?.schedule||p?.schedule
 if(!sched)return null
 const toM=s=>Number(s.slice(0,2))*60+Number(s.slice(3,5))
 const cur=d.getHours()*60+d.getMinutes()
 const hit=dayLessons(sched,d).map(r=>[toM(r.start),toM(r.end)]).find(([,e])=>e>cur)
 return hit||null
}
export function applyScheduleInput(raw,now=new Date()){
 if(!raw)return null
 if(typeof raw==='string')return {rows:parseSchedule(raw),first:today()}
 if(Array.isArray(raw.rows))return {rows:normalizeSchedule(raw.rows),first:raw.first||today()}
 throw Error('请提供有效的课表内容。')
}
export function blocked(state,p,id,now=new Date()){
 const cfg=effective(state,p),scope=typeOfDevice(id)
 const clock=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0')
 if(policy(state).paused||state.campus?.paused?.[roomId(state)])return '学校已暂停学习活动'
 if(cfg.paused)return '家长已暂停全部设备'
 if(cfg.disabled?.includes(id))return '家长已暂停这台设备'
 if(cfg.bed&&cfg.wake&&(cfg.bed>cfg.wake?clock>=cfg.bed||clock<cfg.wake:clock>=cfg.bed&&clock<cfg.wake))return '现在是家庭休息时间'
 if(usage(p)[scope]>=cfg[scope]*60)return scope==='sound'?'今天的听练时间已用完':'今天的屏幕时间已用完'
 return ''
}
export function accountTime(p,scope,seconds){
 p.usage=usage(p)
 p.usage[scope]=Math.min(86400,p.usage[scope]+seconds)
}
export function classSummary(id,room,connected=[]){
 const people=room.people,day=today(),logs=people.flatMap(p=>p.logs.filter(r=>!r.sample&&r.day===day))
 const tasks=people.flatMap(p=>[...p.tasks||[],...p.responses||[]].filter(x=>x.from==='teacher'||x.role==='teacher'))
 const focusMins=people.reduce((s,p)=>s+(p.focus||[]).filter(x=>x.day===day).reduce((a,b)=>a+(b.minutes||0),0),0)
 const listenCount=people.reduce((s,p)=>s+(p.listens||[]).filter(x=>x.day===day).length,0)
 const teachCount=people.reduce((s,p)=>s+(p.teachLogs||[]).filter(x=>x.day===day).length,0)
 const watchFlags=people.reduce((s,p)=>s+(p.watchFlags||[]).filter(f=>!f.resolved).length,0)
 const streakActive=people.filter(p=>(p.streak?.days||0)>=2).length
 return {id,count:people.length,active:people.filter(p=>p.logs.some(x=>!x.sample&&x.day===day)).length,
  attempts:logs.length,right:logs.filter(x=>x.ok).length,needs:people.reduce((sum,p)=>sum+entries(p).filter(x=>x.stage<2).length,0),
  todo:tasks.length,done:tasks.filter(x=>x.done).length,online:connected.length,
  focusMins,listenCount,teachCount,watchFlags,streakActive,
  devices:Object.fromEntries(Object.keys(deviceNames).map(d=>[d,connected.filter(s=>s.device===d).length])),
  pending:(room.artworks||[]).filter(x=>x.status==='pending').length,reported:(room.artworks||[]).filter(x=>x.status==='reported').length,
  holds:Object.values(room.protection||{}).reduce((a,b)=>a+b,0),lesson:room.classTry?.until>Date.now()?room.classTry.mode:null,
  days:Array.from({length:7},(_,i)=>people.reduce((n,p)=>n+p.logs.filter(x=>!x.sample&&x.day===today(i-6)).length,0))}
}
export function updateSchool(campus,a){
 const check=v=>Object.hasOwn(classNames,v)||v==='all'
 if(a.type==='pause'&&check(a.to)&&typeof a.value==='boolean'){
  if(a.to==='all')campus.policy={...campus.policy,paused:a.value}
  else campus.paused={...campus.paused,[a.to]:a.value}
 }else if(a.type==='schoolPolicy'&&[15,30,45,60,90,120].includes(+a.screen)){
  campus.policy={...campus.policy,screen:+a.screen,create:a.create===true,games:a.games===true}
 }else if(a.type==='announce'&&check(a.to)&&Number.isInteger(a.topic)&&bulletin[a.topic]){
  campus.news??=[]
  campus.news.unshift({id:unique(),to:a.to,topic:a.topic,day:today(),receipts:0})
  campus.news=campus.news.slice(0,15)
 }else if(a.type==='withdraw'&&campus.news?.some(n=>n.id===a.id)){
  campus.news=campus.news.filter(n=>n.id!==a.id)
 }else throw Error('请检查学校设置。')
}
export function updateFamily(state,p,a){
 const current=limits(p)
 if(a.type==='pauseFamily'&&typeof a.value==='boolean')p.family={...current,paused:a.value}
 else if(a.type==='device'&&Object.hasOwn(deviceNames,a.device)&&typeof a.value==='boolean'){
  const ids=new Set(current.disabled||[])
  if(a.value)ids.add(a.device);else ids.delete(a.device)
  p.family={...current,disabled:[...ids]}
 }else if(a.type==='limits'){
  const valid=t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t)
  if((a.bed||a.wake)&&(!valid(a.bed)||!valid(a.wake)||a.bed===a.wake))throw Error('请填写不同的入睡和起床时间，或同时留空。')
  if(![a.screen,a.sound].every(x=>[5,10,15,20,30,45,60,90,120].includes(+x)))throw Error('请选择可用的时长。')
  p.family={...current,screen:+a.screen,sound:+a.sound,create:a.create===true,games:a.games===true,bed:a.bed||'',wake:a.wake||''}
 }else if(a.type==='ack'){
  studentAckNotice(state,p,a.id)
 }else if(a.type==='praise'){
  return addPraise(p,'parent',Number(a.choice),a.teachId)
 }else if(a.type==='replyTimeRequest'){
  if(!p.timeRequest||p.timeRequest.day!==today()||p.timeRequest.status!=='pending')throw Error('当前没有待处理的延时申请。')
  if(!['approve','decline'].includes(a.decision))throw Error('请选择同意或休息建议。')
  const ok=a.decision==='approve'
  p.timeRequest.status=ok?'approved':'declined'
  p.praises??=[]
  p.praises.unshift({id:unique(),from:'parent',text:ok?'已同意延长 10 分钟，加油收尾！':'今天先让眼睛休息，明天再继续！',day:today(),at:Date.now(),seen:false})
  p.praises=p.praises.slice(0,20)
  return ok?'已为孩子延长今日屏幕时间 10 分钟。':'已温和提醒孩子先休息。'
 }else if(['rolePlan','roleFeedback'].includes(a.type)){
  return roleAction(p,'parent',a.type,{group:a.group,choice:a.choice})
 }else throw Error('请检查家庭设置。')
}
