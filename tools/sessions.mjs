import {randomBytes} from 'node:crypto'
import {demoClass,secondClass} from '../docs/classdemo.js'
import {deviceNames,roomId,classSummary,updateFamily,updateSchool,accountTime,effective,blocked,typeOfDevice} from '../docs/campus.js'
import {today,types,pool,record} from '../docs/model.js?v=school2'
import {entries,report} from '../docs/mistake-book.js?v=studio1'
import {roleAction} from '../docs/roles.js?v=campus1'
import {categories,decide,event,queue} from '../docs/guardian.js'
import {validateProject} from '../docs/program.js'
import {unique} from '../docs/recipes.js?v=school2'
const random=()=>randomBytes(24).toString('base64url')
const check=condition=>{if(!condition)throw Error('操作不可用，请检查角色和数据。')}
export const roleNames={school:'学校',teacher:'教师',parent:'家长',student:'学生'}
export function createNetwork(clock=Date.now){
 const rooms={c3:demoClass(),c2:secondClass()}
 const campus={news:[]},tickets=new Map(),clients=new Map()
 let rev=1,previous=clock()
 for(const [id,room] of Object.entries(rooms)){
  room.campus=campus;room.classId=id
  for(const p of room.people)delete p.works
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
   if(charged.has(key)||blocked(room,p,c.device,new Date(now))||room.classTry?.until>now&&(room.classTry.mode==='closed'||c.device!=='tablet'))continue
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
   classId:group,classTry:room.classTry||null,devices:devices(group,role==='teacher'?undefined:index)}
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
    room.classTry=a.mode==='end'?null:{subject:'同步课堂',mode:a.mode,until:clock()+600000,revision:clock()}
    return
   }
   if(a.type==='review'){
    const w=room.artworks.find(w=>w.id===a.id)
    check(w);decide(w,a.action,a.reason);return
   }
   if(a.type==='clear'){room.protection={};return}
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
  check(!blocked(room,p,device,new Date(clock())))
  const mode=room.classTry?.mode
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
   record(p,app,row,a.ok,a.self?'self':a.mode,false,{subject:base.type,device,usedHint:!!a.hint,at:clock(),partial:!!a.partial,completedOK:a.ok&&a.completedOK!==false,activity:a.mode})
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
   p.focus=[...p.focus||[],{day:today(),minutes:a.minutes}].slice(-120)
   return
  }
  throw Error('该操作不在当前设备的同步范围内。')
 }
 function exchange(token,{since,action,id,active}={}){
  tick()
  const c=clients.get(token)
  if(!c||c.expiry<=clock())return null
  if(c.away){c.away=false;rev++}
  c.seen=clock();c.active=active!==false
  let message
  if(action&&!c.recent.has(id)){
   check(typeof id==='string'&&/^[a-f0-9]{16}$/.test(id))
   message=mutate(c,action);c.recent.add(id)
   if(c.recent.size>500)c.recent.delete(c.recent.values().next().value)
   rev++
  }
  return {rev,role:c.role,device:c.device,message,view:since===rev&&!action?undefined:structuredClone(snapshot(c))}
 }
 function roster(){
  tick()
  return {groups:Object.fromEntries(Object.entries(rooms).map(([id,r])=>[id,r.people.map(p=>p.name)])),
   clients:[...clients.values()].map(({id,role,device,group,index,seen})=>({id,role,device,group,index,online:live({seen})}))}
 }
 return {issue,join,exchange,tick,roster,revoke,clear(){clients.clear();tickets.clear();rev++}}
}
