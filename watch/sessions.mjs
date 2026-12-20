// Keep the original pairing service authoritative for roles, time limits,
// action validation, revocation and duplicate submission handling.
import {createNetwork as createWebNetwork} from '../tools/sessions.mjs'
import {quiz,cards,subjects,watchView,version,watchLock} from './watch.mjs'

function check(ok){
 if(!ok)throw Error('请检查手表配对、题库版本和答题信息。')
}

function buildAction(student,packetVersion,action){
 check(action&&typeof action==='object')
 if(action.type==='attempt'){
  const {deck,mode,row,ok,self,answer}=action
  const subject=subjects.findIndex(([d])=>d===deck)
  const rows=subject<0?[]:cards(student)[subject]
  check(packetVersion===version(student)&&typeof self==='boolean'&&
   (mode===subjects[subject]?.[1]||(!self&&deck==='earth'&&mode==='listen'))&&Number.isInteger(row)&&row>=0&&row<rows.length&&typeof ok==='boolean')
  if(!self){
   const options=quiz(deck,rows,row).slice(0,3)
   check(options.includes(answer)&&ok===(answer===options[0]))
  }
  if(action.conf!==undefined)check(Number.isInteger(action.conf)&&action.conf>=0&&action.conf<=2&&(action.ok?action.conf>=1:action.conf===0))
  return {type:'attempt',self,deck,mode,row,ok,hint:action.hint===true,...(action.conf!==undefined?{conf:action.conf}:{})}
 }
 if(action.type==='ackNotice'||action.type==='seenPraise'){
  check(typeof action.id==='string'&&action.id.length>0&&action.id.length<=40)
  return {type:action.type,id:action.id}
 }
 if(action.type==='done'){
  check(typeof action.id==='string'&&action.id.length>0&&action.id.length<=40&&typeof action.done==='boolean')
  return {type:'done',id:action.id,done:action.done}
 }
 if(action.type==='flag'||action.type==='teachDone'){
  const {deck,row}=action
  if(deck==='custom'){
   check(Number.isInteger(row)&&row>=0&&row<(student.watchDeck?.cards?.length||0))
  }else{
   const subject=subjects.findIndex(([d])=>d===deck)
   const rows=subject<0?[]:cards(student)[subject]
   check(packetVersion===version(student)&&Number.isInteger(row)&&row>=0&&row<rows.length)
  }
  return {type:action.type,deck,row}
 }
 if(action.type==='focus'){
  check([5,10,15].includes(action.minutes))
  return {type:'focus',minutes:action.minutes}
 }
 if(action.type==='customAttempt'){
  check(typeof action.deckVer==='string'&&Number.isInteger(action.index)&&typeof action.ok==='boolean')
  return {type:'customAttempt',deckVer:action.deckVer,index:action.index,ok:action.ok}
 }
 if(action.type==='setPact'||action.type==='requestTime'){
  check(Number.isInteger(action.choice)&&action.choice>=0&&action.choice<=2)
  return {type:action.type,choice:action.choice}
 }
 check(false)
}

export function createNetwork(clock=Date.now,coach=null,options={}){
 const hub=createWebNetwork(clock,options)
 const tickets=new Map()
 function issue(grant){
  const ticket=hub.issue(grant)
  for(const [key,expiry] of tickets)if(expiry<=clock())tickets.delete(key)
  if(grant.role==='student'&&grant.device==='watch')tickets.set(ticket,clock()+300000)
  return ticket
 }
 function join(ticket,watch=false){
  if(watch)check(tickets.has(ticket))
  tickets.delete(ticket)
  return hub.join(ticket)
 }
 function exchange(token,packet={}){
  if(packet.watch!==1)return hub.exchange(token,packet)
  const {action,id,active,batch,tel}=packet
  let telemetry
  if(tel!==undefined){
   check(Array.isArray(tel)&&tel.length===3&&tel.every(Number.isInteger)&&tel[0]>=-1&&tel[0]<=100&&(tel[1]===0||tel[1]===1)&&tel[2]>=0&&tel[2]<=24)
   telemetry={battery:tel[0],charging:tel[1]===1,queued:tel[2]}
  }
  let result=hub.exchange(token,{active,telemetry})
  if(!result)return null
  check(result.role==='student'&&result.device==='watch')
  let accepted=false
  let batchAck
  if(action){
   check(typeof id==='string'&&/^[a-f0-9]{16}$/.test(id))
   const forwarded=buildAction(result.view.people[0],packet.version,action)
   try{
    result=hub.exchange(token,{active,id,action:forwarded})
    if(!result)return null
    accepted=true
   }catch(error){
    // A pause can arrive while a grade is in flight. A previously accepted
    // retry still succeeds through the shared session's deduplication.
    if(!watchLock(result.view,result.view.people[0],new Date(clock())))throw error
   }
  }
  if(Array.isArray(batch)){
   check(batch.length<=16)
   batchAck=[]
   const locked=!!watchLock(result.view,result.view.people[0],new Date(clock()))
   if(!locked){
    for(const item of batch){
     check(item&&typeof item.id==='string'&&/^[a-f0-9]{16}$/.test(item.id))
     let forwarded
     try{
      forwarded=buildAction(result.view.people[0],item.version??packet.version,item.action)
     }catch(err){
      // Never let a single stale custom deck item block the rest of the offline queue.
      if(item.action?.type==='customAttempt'){batchAck.push(item.id);continue}
      throw err
     }
     try{
      const next=hub.exchange(token,{active,id:item.id,action:forwarded})
      if(!next)return null
      result=next
      batchAck.push(item.id)
     }catch(error){
      if(watchLock(result.view,result.view.people[0],new Date(clock())))break
      if(forwarded.type==='customAttempt'){batchAck.push(item.id);continue}
      throw error
     }
    }
   }
  }
  const student=result.view.people[0]
  const reply={...watchView(result.view,student,new Date(clock()),packet.dial===1),accepted}
  if(batchAck)reply.batchAck=batchAck
  if(!reply.lock&&packet.wantDeck===1&&student.watchDeck?.cards?.length){
   reply.cdeck={v:student.watchDeck.version,t:student.watchDeck.title,cards:student.watchDeck.cards}
  }
  if(!reply.lock&&packet.dial===1&&coach?.enabled){
   reply.model=true
   if(packet.ask){
    check(Array.isArray(packet.ask)&&(packet.ask.length===3||packet.ask.length===4)&&packet.ask.every(Number.isInteger))
    const [d,r,kind,wrongSlot]=packet.ask
    const rows=cards(student)[d]
    const row=rows?.[r]
    check(row&&(kind===0||kind===1)&&(wrongSlot===undefined||wrongSlot===1||wrongSlot===2))
    let wrongAnswer=''
    if(wrongSlot===1||wrongSlot===2){
     const options=quiz(subjects[d][0],rows,r)
     wrongAnswer=options[wrongSlot]||''
    }
    reply.reply=coach.ask(row,kind===1,wrongAnswer)
   }
  }
  return reply
 }
 return {...hub,issue,join,exchange,clear(){tickets.clear();hub.clear()}}
}
