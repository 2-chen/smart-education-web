// Only the two fixed demonstration decks are embedded in the watch.
import {createHash} from 'node:crypto'
import {pool,nextRow,count,logs,reviewSchedule,today} from '../docs/model.js?v=school2'
import {blocked,schoolNotices,bulletin,effective,usage,activeClassLesson,nextClassWindow} from '../docs/campus.js'
import {pointsState,streakState} from '../docs/reward.js?v=school2'
const toMin=t=>typeof t==='string'&&/^\d\d:\d\d$/.test(t)?Number(t.slice(0,2))*60+Number(t.slice(3,5)):-1
export const subjects=[['earth','meaning'],['decimal','times']]
const apps=p=>subjects.map(([deck,mode])=>{
 const app=p.apps.find(a=>a.deck===deck&&a.mode===mode)
 if(!app)throw Error('手表题库不可用')
 return app
})
export const cards=p=>apps(p).map(a=>pool(a,p).map(row=>row.slice(0,2)))
export const version=p=>createHash('sha256').update(JSON.stringify(cards(p))).digest('hex').slice(0,16)
export function watchLock(room,p,now){
 const b=blocked(room,p,'watch',now)
 if(b)return b
 const lesson=activeClassLesson(room,p,now)
 return lesson?('课堂进行中'+(lesson.subject&&lesson.subject!=='同步课堂'?' · '+lesson.subject:'')):''
}
// Wire format [deck index, row index, reason]. The watch gets no history.
export function sprint(p){
 const candidates=[]
 let first=0
 const decks=apps(p)
 const latest=p.logs.findLast(l=>!l.partial&&decks.some(a=>l.id===a.id&&l.deck===a.deck))
 if(latest?.deck===decks[0].deck)first=1
 for(const [subject,app] of decks.entries()){
  const schedule=new Map(reviewSchedule(p,app).map(item=>[item.row[0],item]))
  const last=new Map(logs(p,app).filter(l=>!l.partial).map((l,index)=>[l.row[0],{...l,index}]))
  for(const [row,[key]] of pool(app,p).entries()){
   const recent=last.get(key),item=schedule.get(key)
   // 0 new, 1 tablet miss, 2 watch miss, 3 due or hesitant recall, 4 practice, 5 other miss
   const hesitant=recent&&recent.ok&&(recent.conf===1||recent.usedHint)
   const reason=!item?0:!item.streak?(recent.device==='tablet'?1:recent.device==='watch'?2:5):(item.due<=0||hesitant)?3:4
   const priority=[2,0,0,1,3,0][reason]
   candidates.push({subject,row,reason,priority,due:item?.due??0,index:recent?.index??-1})
  }
 }
 const plan=[]
 while(plan.length<3){
  candidates.sort((a,b)=>a.priority-b.priority||(a.subject===first?0:1)-(b.subject===first?0:1)||
    a.due-b.due||a.index-b.index||a.row-b.row)
  const {subject,row,reason}=candidates.shift()
  plan.push([subject,row,reason])
  first=1-subject
 }
 return plan
}

// Slot 0 is correct. The firmware shuffles the display order for every attempt.
export function quiz(deck,rows,i){
 const [q,answer,example]=rows[i]
 if(deck==='earth')return [answer,rows[(i+3)%rows.length][1],rows[(i+9)%rows.length][1],example]
 const [x,y]=q.split(' × ').map(n=>Math.round(Number(n)*10))
 return [answer,String(x*y/10),String((x+1)*y/100),x+' × '+y+' = '+x*y]
}

// A 13-bit shift register encodes up to 12 attempts plus a sentinel.
export function dialStats(p){
 const decks=apps(p)
 const done=decks.reduce((n,a)=>n+Math.min(a.goal,count(p,a)),0)
 return [done,decks.reduce((n,a)=>n+a.goal,0),...decks.map(app=>
  logs(p,app).filter(l=>!l.partial&&(!l.usedHint||!l.ok)).slice(-12)
   .reduce((bits,l)=>bits*2+Number(l.completedOK??l.ok),1))]
}
export function watchView(room,p,now,dial=false){
 const lock=watchLock(room,p,now)
 const time=now.getHours()*3600+now.getMinutes()*60+now.getSeconds()
 const view={watch:1,time,lock,version:version(p)}
 if(dial){
  view.date=now.getFullYear()*10000+(now.getMonth()+1)*100+now.getDate()
  if(!lock){
   view.progress=dialStats(p)
   const note=schoolNotices(room).find(n=>!p.ack?.includes(n.id))
   if(note)view.notice=[note.id,bulletin[note.topic][0],bulletin[note.topic][1]]
   const task=(p.tasks||[]).find(t=>t.day===today()&&t.from&&!t.done)
   if(task)view.task=[task.id,task.from==='teacher'?'老师':'家长',task.name.replace(/^(老师|家长) · /,'')]
   const pr=(p.praises||[]).find(x=>!x.seen)
   if(pr)view.praise=[pr.id,pr.from==='teacher'?'老师':'家长',pr.text]
   const flags=(p.watchFlags||[]).filter(f=>!f.resolved).length
   if(flags)view.flags=flags
   if(p.watchDeck?.cards?.length){
    view.cver=p.watchDeck.version
    view.ctitle=p.watchDeck.title
    view.ccnt=p.watchDeck.cards.length
   }
   const pts=pointsState(p).total
   if(pts)view.pts=pts
   const st=streakState(p)
   if(st.days>0||st.freezes>0)view.streak=[st.days,st.lastDay===today()?1:0,st.freezes]
   const cfg=effective(room,p)
   view.policy=[toMin(cfg.bed),toMin(cfg.wake),Math.max(0,cfg.screen*60-usage(p).screen)]
   const cwin=nextClassWindow(room,p,now)
   if(cwin)view.cwin=cwin
  }
 }
 if(!lock)view.sprint=sprint(p)
 if(!lock)view.next=apps(p).map(app=>{
  const q=nextRow(p,app)
  const index=pool(app,p).findIndex(row=>row[0]===q[0])
  return [index,app.goal-count(p,app)%app.goal]
 })
 return view
}
