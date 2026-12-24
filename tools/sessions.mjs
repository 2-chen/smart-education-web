import {randomBytes} from 'node:crypto'
import {demoClass,secondClass} from '../docs/classdemo.js'
import {deviceNames,roomId,classSummary,updateFamily,updateSchool,accountTime,effective,blocked,typeOfDevice,addPraise,studentAckNotice,activeClassLesson,applyScheduleInput,setPact,checkPactProgress,requestExtraTime} from '../docs/campus.js'
import {today,types,pool,record} from '../docs/model.js?v=school2'
import {entries,report} from '../docs/mistake-book.js?v=studio1'
import {roleAction} from '../docs/roles.js?v=campus1'
import {categories,decide,event,queue,inspect} from '../docs/guardian.js'
import {validateWatchDeck,extractWatchDeck} from '../docs/watch-deck.js'
import {buildPersonalizedWatchDeck} from '../docs/variants.js'
import {awardPoints,redeemPoints,touchStreak,buyFreeze} from '../docs/reward.js?v=school2'
import {validateProject} from '../docs/program.js'
import {unique} from '../docs/recipes.js?v=school2'
import {loadStore,saveStore,clearStore} from './store.mjs'
const random=()=>randomBytes(24).toString('base64url')
const check=condition=>{if(!condition)throw Error('操作不可用，请检查角色和数据。')}
export const roleNames={school:'学校',teacher:'教师',parent:'家长',student:'学生'}
export function createNetwork(clock=Date.now,options={}){
 const storePath=options?.storePath||''
 const fresh=()=>{
  const r={c3:demoClass(),c2:secondClass()},c={news:[]}
  for(const [id,room] of Object.entries(r)){
   room.campus=c;room.classId=id
   for(const p of room.people)delete p.works
  }
  return {rooms:r,campus:c}
 }
 let {rooms,campus}=fresh()
 const saved=loadStore(storePath)
 if(saved){
  rooms=saved.rooms;campus=saved.campus
  for(const [id,room] of Object.entries(rooms)){room.campus=campus;room.classId=id}
 }
 const tickets=new Map(),clients=new Map()
 let rev=1,previous=clock()
 function persist(){
  if(storePath)saveStore(storePath,{rooms,campus})
 }
 function resetData(){
  clearStore(storePath)
  const next=fresh()
  rooms=next.rooms;campus=next.campus
  rev++
  persist()
 }
 const live=s=>clock()-s.seen<5500
 const sessions=()=>[...clients.values()].filter(live)
 function issue({role,group='c3',index=0,device='tablet'}){
  check(Object.hasOwn(roleNames,role)&&Object.hasOwn(rooms,group)&&Number.isInteger(index)&&!!rooms[group].people[index]&&Object.hasOwn(deviceNames,device))
  check(tickets.size<100&&clients.size<100)
  const ticket=random()
  tickets.set(ticket,{role,group,index,device,expiry:clock()+300000})
  return ticket
 }
 function join(ticket){
  const grant=tickets.get(ticket)
  tickets.delete(ticket)
  check(grant&&grant.expiry>clock())
  const token=random()
  clients.set(token,{...grant,id:random().slice(0,12),seen:clock(),expiry:clock()+14400000,active:true,recent:new Set()})
  rev++
  return token
 }
 function revoke(id){
  for(const [key,c] of clients)if(c.id===id){clients.delete(key);rev++}
 }
 function tick(){
  const now=clock(),seconds=Math.floor((now-previous)/1000)
  if(seconds<1)return
  previous+=seconds*1000
  for(const map of [tickets,clients])for(const [key,s] of map)if(s.expiry<=now){map.delete(key);rev++}
  const charged=new Set()
  for(const c of clients.values()){
   if(!live(c)){if(!c.away){c.away=true;rev++}continue}
   if(c.role!=='student'||!c.active)continue
   const room=rooms[c.group],p=room.people[c.index],scope=typeOfDevice(c.device)
   const key=c.group+c.index+scope
   const lesson=activeClassLesson(room,p,now)
   if(charged.has(key)||blocked(room,p,c.device,new Date(now))||lesson&&(lesson.mode==='closed'||c.device!=='tablet'))continue
   charged.add(key);accountTime(p,scope,Math.min(3,seconds))
   if(p.usage[scope]%10===0||blocked(room,p,c.device,new Date(now)))rev++
  }
  for(const room of Object.values(rooms))if(room.classTry&&room.classTry.until<=now){delete room.classTry;rev++}
 }
 function devices(group,index){
  return sessions().filter(s=>s.role==='student'&&s.group===group&&(index===undefined||s.index===index)).map(s=>({device:s.device,code:rooms[group].people[s.index].playCode}))
 }
 function snapshot(c){
  const {role,group,index}=c,room=rooms[group],p=room.people[index]
  if(role==='school')return {campus,classes:Object.entries(rooms).map(([id,r])=>classSummary(id,r,devices(id)))}
  const scoped={campus:{policy:campus.policy,paused:{[group]:campus.paused?.[group]},news:campus.news.filter(n=>n.to==='all'||n.to===group).map(({id,to,topic,day})=>({id,to,topic,day}))},
   classId:group,schedule:room.schedule||null,tempBreakUntil:room.tempBreakUntil||0,classTry:activeClassLesson(room,p,clock()),devices:devices(group,role==='teacher'?undefined:index)}
  const people=(role==='teacher'?room.people:[p]).map(({sent,works,...student})=>student)
  if(role==='parent')return {...scoped,people,artworks:room.artworks.filter(w=>w.author===p.author).map(({project,status})=>({title:project.title,status}))}
  if(role==='teacher')return {...scoped,people,artworks:room.artworks,protection:room.protection||{}}
  return {...scoped,people,artworks:room.artworks.filter(w=>w.status==='approved'||w.author===p.author)}
 }
 function mutate(c,a){
  const {role,group,index,device}=c,room=rooms[group],p=room.people[index]
  if(role==='school')return updateSchool(campus,a)
  if(role==='parent'){
   if(a.type==='roleFeedback')check(a.topic&&a.topic===report(p,'parent')?.groups[Number(a.group?.slice(5))])
   return updateFamily(room,p,a)
  }
  if(role==='teacher'){
   if(a.type==='class'){
    check(['closed','english','math','dict','create','end'].includes(a.mode))
    if(a.mode==='create')check(campus.policy?.create!==false)
    if(a.mode==='end'){
     const schedLesson=activeClassLesson({...room,classTry:null},room.people[0],clock())
     room.classTry=null
     if(schedLesson)room.tempBreakUntil=schedLesson.until
    }else{
     room.tempBreakUntil=0
     room.classTry={subject:'同步课堂',mode:a.mode,until:clock()+600000,revision:clock()}
    }
    return
   }
   if(a.type==='tcSchedule'){
    if(!a.text&&!a.rows){delete room.schedule;room.tempBreakUntil=0;return '已清除班级自动课表。'}
    room.schedule=applyScheduleInput(a.text||a,new Date(clock()))
    room.tempBreakUntil=0
    return '班级课表已下发（共 '+room.schedule.rows.length+' 节课），上课自动锁表、下课自动恢复。'
   }
   if(a.type==='review'){
    const w=room.artworks.find(w=>w.id===a.id)
    check(w);decide(w,a.action,a.reason);return
   }
   if(a.type==='clear'){room.protection={};return}
   if(a.type==='tcPushDeck'){
    let raw={title:a.title,cards:a.cards}
    if(a.artworkId){
     const w=room.artworks.find(x=>x.id===a.artworkId&&x.status==='approved')
     check(w)
     raw=extractWatchDeck(w.project)
     check(raw)
    }
    const deck=validateWatchDeck(raw,inspect)
    for(const student of room.people){
     if(student.watchDeck?.version&&student.watchDeck.version!==deck.version){
      student.watchDeckHistory=[student.watchDeck,...(student.watchDeckHistory||[]).filter(d=>d.version!==student.watchDeck.version)].slice(0,3)
     }
     student.watchDeck={...deck,fromTeacher:true,updatedAt:clock()}
    }
    return '已将《'+deck.title+'》（'+deck.cards.length+' 张卡）同步到全班 '+room.people.length+' 位同学的手表。'
   }
   if(a.type==='tcPushPersonalized'){
    const tiers={repair:0,consolidate:0,challenge:0}
    for(const student of room.people){
     const built=buildPersonalizedWatchDeck(student,entries(student))
     const deck=validateWatchDeck(built,inspect)
     if(student.watchDeck?.version&&student.watchDeck.version!==deck.version){
      student.watchDeckHistory=[student.watchDeck,...(student.watchDeckHistory||[]).filter(d=>d.version!==student.watchDeck.version)].slice(0,3)
     }
     student.watchDeck={...deck,fromTeacher:true,tier:built.tier,updatedAt:clock()}
     tiers[built.tier]=(tiers[built.tier]||0)+1
    }
    return '已按学情分层推送至全班 '+room.people.length+' 块手表（靶向补弱 '+tiers.repair+' 人 · 变式巩固 '+tiers.consolidate+' 人 · 免做拔高 '+tiers.challenge+' 人）。'
   }
   const kid=room.people.find(x=>x.playCode===a.code)
   check(kid)
   if(a.type==='tcPlan'){
    let added=0
    for(const student of a.target==='all'?room.people:[kid]){
     const before=student.tasks?.length||0
     roleAction(student,'teacher','rolePlan',{choice:a.choice})
     if(student.tasks.length>before)added++
    }
    return added?'已为 '+added+' 位同学加入今日计划。':'今天已安排这项任务。'
   }
   if(a.type==='praise')return addPraise(kid,'teacher',Number(a.choice),a.teachId)
   check(a.type==='tcFeedback')
   const r=report(kid,'teacher')
   check(r&&r.groups[Number(a.group?.slice(5))]===a.topic&&!kid.responses?.some(t=>t.role==='teacher'&&t.group===a.topic&&!t.done))
   return roleAction(kid,'teacher','roleFeedback',{group:a.group,choice:a.choice})
  }
  check(role==='student')
  if(a.type==='report'){
   const w=room.artworks.find(w=>w.id===a.id&&w.author!==p.author)
   check(w);decide(w,'report',a.reason);return
  }
  if(a.type==='withdraw'){
   room.artworks=room.artworks.filter(w=>w.id!==a.id||w.author!==p.author)
   return
  }
  if(a.type==='hold'){
   check(Object.hasOwn(categories,a.category));event(room,a.category);return
  }
  const blockReason=blocked(room,p,device,new Date(clock()))
  if(a.type==='requestTime'){
   check(!blockReason||blockReason==='今天的屏幕时间已用完')
   return requestExtraTime(p,Number(a.choice))
  }
  check(!blockReason)
  if(a.type==='setPact'){
   const msg=setPact(p,Number(a.choice))
   checkPactProgress(p,awardPoints)
   return msg
  }
  const mode=activeClassLesson(room,p,clock())?.mode
  check(mode!=='closed'&&(!mode||device==='tablet'))
  if(a.type==='submit'){
   check((!mode||mode==='create')&&effective(room,p).create&&typeof a.work==='string'&&/^[a-f0-9]{16}$/.test(a.work)&&room.artworks.length<100)
   queue(room,p,validateProject(a.project),{id:a.work},unique)
   return
  }
  if(a.type==='attempt'){
   const base=p.apps.find(app=>app.deck===a.deck)
   check(base&&Object.hasOwn(types[base.type].modes,a.mode)&&typeof a.ok==='boolean'&&Number.isInteger(a.row))
   if(mode)check(mode==='math'?base.type==='math':base.type==='words'&&a.mode===({english:'meaning',dict:'dict'})[mode])
   const app={...base,mode:a.mode},row=pool(app,p)[a.row]
   check(row)
   const conf=Number.isInteger(a.conf)&&a.conf>=0&&a.conf<=2?a.conf:(a.ok?(a.hint?1:2):0)
   if(a.ok)check(conf>=1);else check(conf===0)
   record(p,app,row,a.ok,a.self?'self':a.mode,false,{subject:base.type,device,usedHint:!!a.hint,conf,at:clock(),partial:!!a.partial,completedOK:a.ok&&a.completedOK!==false,activity:a.mode})
   if(!a.partial){touchStreak(p);checkPactProgress(p,awardPoints)}
   if(a.ok&&!a.partial)awardPoints(p,2)
   p.logs=p.logs.slice(-800)
   return
  }
  check(!mode)
  if(a.type==='done'){
   const task=p.tasks?.find(t=>t.id===a.id)
   check(task&&typeof a.done==='boolean');task.done=a.done;return
  }
  if(a.type==='corrected'){
   const task=p.responses?.find(t=>t.id===a.id&&t.role==='teacher')
   check(task);task.done=true;return
  }
  if(a.type==='listen'){
   check(p.apps.some(app=>app.deck===a.deck))
   p.listens=[...p.listens||[],{day:today(),deck:a.deck,device}].slice(-300)
   return
  }
  if(a.type==='focus'){
   check([5,10,15].includes(a.minutes))
   p.focus=[...p.focus||[],{day:today(),minutes:a.minutes,device}].slice(-120)
   touchStreak(p);checkPactProgress(p,awardPoints)
   const gained=awardPoints(p,a.minutes*2)
   return gained?'专注完成！获得 '+gained+' 航海积分，记得远眺护眼。':'专注完成，记得远眺护眼。'
  }
  if(a.type==='ackNotice'){
   return studentAckNotice(room,p,a.id)
  }
  if(a.type==='flag'){
   let row,label
   if(a.deck==='custom'){
    const card=p.watchDeck?.cards?.[a.row]
    check(card)
    row=[card[0],card[1],card[4]||'']
    label=card[0]
   }else{
    const base=p.apps.find(app=>app.deck===a.deck)
    check(base&&Number.isInteger(a.row))
    row=pool(base,p)[a.row]
    check(row)
    label=row[0]
   }
   p.watchFlags??=[]
   const existing=p.watchFlags.find(f=>!f.resolved&&f.deck===a.deck&&f.row[0]===row[0])
   if(!existing){
    p.watchFlags.unshift({id:unique(),deck:a.deck,row:row.slice(0,3),label,day:today(),at:clock(),resolved:false})
    p.watchFlags=p.watchFlags.slice(0,30)
   }
   return '已标记，可到平板端深挖或做成练习工具。'
  }
  if(a.type==='resolveFlag'){
   const item=p.watchFlags?.find(f=>f.id===a.id)
   check(item)
   item.resolved=true
   return
  }
  if(a.type==='teachDone'){
   let label
   if(a.deck==='custom'){
    const card=p.watchDeck?.cards?.[a.row]
    check(card)
    label=card[0]
   }else{
    const base=p.apps.find(app=>app.deck===a.deck)
    check(base&&Number.isInteger(a.row))
    const row=pool(base,p)[a.row]
    check(row)
    label=row[0]
   }
   p.teachLogs??=[]
   if(p.teachLogs[0]?.day===today()&&p.teachLogs[0].label===label&&clock()-(p.teachLogs[0].at||0)<60000){
    return '已记录过本次讲解啦，家人可在家长端点赞鼓励。'
   }
   p.teachLogs.unshift({id:unique(),deck:a.deck,label,day:today(),at:clock(),praised:false})
   p.teachLogs=p.teachLogs.slice(0,30)
   touchStreak(p);checkPactProgress(p,awardPoints)
   const gained=awardPoints(p,10)
   return gained?'已记录亲子讲解（+'+gained+' 航海积分），家人可在家长端点赞鼓励。':'已记录亲子讲解，家人可以在家长端点赞鼓励。'
  }
  if(a.type==='seenPraise'){
   const pr=p.praises?.find(x=>x.id===a.id)
   check(pr)
   pr.seen=true
   return
  }
  if(a.type==='pushWatchDeck'){
   check(effective(room,p).create)
   const deck=validateWatchDeck(a,inspect)
   if(p.watchDeck?.version&&p.watchDeck.version!==deck.version){
    p.watchDeckHistory=[p.watchDeck,...(p.watchDeckHistory||[]).filter(d=>d.version!==p.watchDeck.version)].slice(0,3)
   }
   p.watchDeck={...deck,updatedAt:clock()}
   return '已同步《'+deck.title+'》（'+deck.cards.length+' 张卡）到手表。'
  }
  if(a.type==='customAttempt'){
   const targetDeck=p.watchDeck?.version===a.deckVer?p.watchDeck:(p.watchDeckHistory||[]).find(d=>d.version===a.deckVer)
   check(targetDeck&&Number.isInteger(a.index)&&a.index>=0&&a.index<targetDeck.cards.length&&typeof a.ok==='boolean')
   const card=targetDeck.cards[a.index]
   const row=[card[0],card[1],card[4]||'']
   p.decks??={}
   p.decks.custom??={type:'cards',name:'手表随身卡组',rows:[]}
   if(!p.decks.custom.rows.some(r=>r[0]===row[0]&&r[1]===row[1])){
    p.decks.custom.rows=[row,...p.decks.custom.rows].slice(0,120)
   }
   p.logs.push({id:'watch-custom',deck:'custom',name:targetDeck.title,day:today(),row,ok:a.ok,mode:'pick',device,subject:'cards',course:targetDeck.fromTeacher?'分层推题':'手表卡组',skill:targetDeck.title,external:true,studio:!targetDeck.fromTeacher,at:clock()})
   touchStreak(p);checkPactProgress(p,awardPoints)
   if(a.ok)awardPoints(p,2)
   p.logs=p.logs.slice(-800)
   return
  }
  if(a.type==='redeemPoints'){
   check(effective(room,p).games)
   const mins=redeemPoints(p)
   return '已用 30 航海积分兑换 '+mins+' 分钟益智时长！'
  }
  if(a.type==='buyFreeze'){
   const count=buyFreeze(p)
   return '已用 20 航海积分兑换 1 张护航冻结卡（当前 '+count+' 张）。'
  }
  throw Error('该操作不在当前设备的同步范围内。')
 }
 function exchange(token,{since,action,id,active,telemetry}={}){
  tick()
  const c=clients.get(token)
  if(!c||c.expiry<=clock())return null
  if(c.away){c.away=false;rev++}
  c.seen=clock();c.active=active!==false
  if(telemetry&&typeof telemetry==='object'){
   const {battery,charging,queued}=telemetry
   if(Number.isInteger(battery)&&battery>=-1&&battery<=100&&Number.isInteger(queued)&&queued>=0&&queued<=24){
    c.telemetry={battery,charging:charging===true,queued}
   }
  }
  let message
  if(action&&!c.recent.has(id)){
   check(typeof id==='string'&&/^[a-f0-9]{16}$/.test(id))
   message=mutate(c,action);c.recent.add(id)
   if(c.recent.size>500)c.recent.delete(c.recent.values().next().value)
   rev++
   persist()
  }
  return {rev,role:c.role,device:c.device,message,view:since===rev&&!action?undefined:structuredClone(snapshot(c))}
 }
 function roster(){
  tick()
  return {groups:Object.fromEntries(Object.entries(rooms).map(([id,r])=>[id,r.people.map(p=>p.name)])),
   clients:[...clients.values()].map(({id,role,device,group,index,seen,telemetry})=>({id,role,device,group,index,online:live({seen}),telemetry:telemetry||null}))}
 }
 return {issue,join,exchange,tick,roster,revoke,save:persist,resetData,persistent:!!storePath,clear(){clients.clear();tickets.clear();rev++}}
}
