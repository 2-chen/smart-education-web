import {readFileSync,writeFileSync,renameSync,existsSync} from 'node:fs'
import {randomBytes,verify} from 'node:crypto'
import {current,permission,normalize,modes,dateOK} from '../docs/bell.js'
import teacherKey from '../docs/teacher-key.js'
import {createPublicKey} from 'node:crypto'
const publicKey=createPublicKey({key:teacherKey,format:'jwk'})
const random=()=>randomBytes(8).toString('hex')
const file=new URL('../classrooms.local',import.meta.url)
export function classroom(storage=file){
 const rooms=storage&&existsSync(storage)?JSON.parse(readFileSync(storage,'utf8')):{}
 const sessions=new Map()
 function persist(){
  if(!storage)return
  const tmp=new URL('./classroom-write.local',storage)
  writeFileSync(tmp,JSON.stringify(rooms),{mode:0o600})
  renameSync(tmp,storage)
 }
 const requireRoom=id=>{if(!Object.hasOwn(rooms,id))throw Error('找不到班级，请核对班级码。');return rooms[id]}
 function teacher(data,now=Date.now()){
  const {id,action}=data
  if(action==='add'||!Object.keys(rooms).length){
   const code=random().slice(0,10).toUpperCase()
   rooms[code]={name:String(data.name||'五年级 · 一班').slice(0,20),members:{},schedule:null,manual:null,permit:null}
   persist();return teacher({action:'status',id:code},now)
  }
  const code=id||Object.keys(rooms)[0],r=requireRoom(code)
  const period=current(r.schedule,new Date(now))
  if(action==='begin'){
   if(period)throw Error('当前已在课表上课时间内。')
   r.manual={subject:String(data.subject||'临时课堂').trim().slice(0,24)||'临时课堂',until:now+Math.min(120,Math.max(1,Number(data.minutes)||40))*60000}
   r.permit=null
  }
  if(action==='schedule'){
   const rows=normalize(data.rows)
   if(rows.length&&!dateOK(data.first))throw Error('请选择第一周的日期。')
   r.schedule=rows.length?{rows,first:data.first}:null
   r.permit=r.manual=null
  }
  if(action==='end'){r.manual=null;r.permit=null}
  if(action==='close')r.permit=null
  if(action==='allow'){
   const lesson=period||(r.manual?.until>now?r.manual:null)
   if(!lesson)throw Error('请先开始课堂。')
   if(!Object.hasOwn(modes,data.mode)||data.mode==='closed'||(data.target&&!Object.hasOwn(r.members,data.target)))throw Error('请选择开放内容和对象。')
   const until=Math.min(lesson.until,data.minutes?now+Math.max(1,Math.min(120,+data.minutes||5))*60000:lesson.until)
   r.permit={id:random(),mode:data.mode,target:data.target||'',start:now,until,periodEnd:lesson.until}
   r.results={}
  }
  if(action==='drop'){delete r.members[data.target];delete r.results?.[data.target];if(r.permit?.target===data.target)r.permit=null;sessions.delete(code+data.target)}
  if(action!=='status')persist()
  const live=permission(r.schedule,r.manual,r.permit,r.permit?.target,now)
  return {id:code,name:r.name,rooms:Object.entries(rooms).map(([id,x])=>({id,name:x.name})),live,scheduled:!!period,count:r.schedule?.rows.length||0,
   members:Object.keys(r.members).map(key=>({code:key,online:now-(sessions.get(code+key)||0)<7000,...r.results?.[key]})),target:r.permit?.target||''}
 }
 function student(data,now=Date.now()){
  const {id,code,token}=data,r=requireRoom(id)
  if(!/^[A-F0-9]{8}$/.test(code)||!/^[a-f0-9]{16}$/.test(token))throw Error('学习码无效。')
  if(!r.members[code]&&data.join){r.members[code]=token;persist()}
  if(r.members[code]!==token)throw Error('学生未加入此班或已被移除。')
  sessions.set(id+code,now)
  const live=permission(r.schedule,r.manual,r.permit,code,now)
  const progress=data.progress
  if(progress&&r.permit&&live?.revision===r.permit.id&&progress.id===r.permit.id&&Number.isInteger(progress.total)&&progress.total>=0&&progress.total<1000&&Number.isInteger(progress.right)&&progress.right>=0&&progress.right<=progress.total){
   const prior=r.results?.[code]
   if(!prior||progress.total>prior.total){r.results??={};r.results[code]={total:progress.total,right:progress.right};persist()}
  }
  return {name:r.name,schedule:r.schedule,live,now}
 }
 return {teacher,student}
}
export function verifyTeacher(body,signature){
 return Math.abs(Date.now()-JSON.parse(body).timestamp)<15000&&verify('sha256',Buffer.from(body),publicKey,Buffer.from(signature||'','base64'))
}
