// Keep the original pairing service authoritative for roles, time limits,
// action validation, revocation and duplicate submission handling.
import {createNetwork as createWebNetwork} from '../tools/sessions.mjs'
import {quiz,cards,subjects,watchView,version,watchLock} from './watch.mjs'

function check(ok){
 if(!ok)throw Error('请检查手表配对、题库版本和答题信息。')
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
  const {action,id,active}=packet
  let result=hub.exchange(token,{active})
  if(!result)return null
  check(result.role==='student'&&result.device==='watch')
  let accepted=false
  if(action){
   check(typeof id==='string'&&/^[a-f0-9]{16}$/.test(id))
   let forwarded
   if(action.type==='attempt'){
    const {deck,mode,row,ok,self,answer}=action
    const subject=subjects.findIndex(([d])=>d===deck)
    const rows=subject<0?[]:cards(result.view.people[0])[subject]
    check(packet.version===version(result.view.people[0])&&typeof self==='boolean'&&
     (mode===subjects[subject]?.[1]||(!self&&deck==='earth'&&mode==='listen'))&&Number.isInteger(row)&&row>=0&&row<rows.length&&typeof ok==='boolean')
    if(!self){
     const options=quiz(deck,rows,row).slice(0,3)
     check(options.includes(answer)&&ok===(answer===options[0]))
    }
    forwarded={type:'attempt',self,deck,mode,row,ok,hint:action.hint===true}
   }else if(action.type==='ackNotice'||action.type==='seenPraise'){
    check(typeof action.id==='string'&&action.id.length>0&&action.id.length<=40)
    forwarded={type:action.type,id:action.id}
   }else if(action.type==='done'){
    check(typeof action.id==='string'&&action.id.length>0&&action.id.length<=40&&typeof action.done==='boolean')
    forwarded={type:'done',id:action.id,done:action.done}
   }else if(action.type==='flag'||action.type==='teachDone'){
    const {deck,row}=action
    if(deck==='custom'){
     check(Number.isInteger(row)&&row>=0&&row<(result.view.people[0].watchDeck?.cards?.length||0))
    }else{
     const subject=subjects.findIndex(([d])=>d===deck)
     const rows=subject<0?[]:cards(result.view.people[0])[subject]
     check(packet.version===version(result.view.people[0])&&Number.isInteger(row)&&row>=0&&row<rows.length)
    }
    forwarded={type:action.type,deck,row}
   }else if(action.type==='focus'){
    check([5,10,15].includes(action.minutes))
    forwarded={type:'focus',minutes:action.minutes}
   }else if(action.type==='customAttempt'){
    check(typeof action.deckVer==='string'&&Number.isInteger(action.index)&&typeof action.ok==='boolean')
    forwarded={type:'customAttempt',deckVer:action.deckVer,index:action.index,ok:action.ok}
   }else check(false)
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
  const student=result.view.people[0]
  const reply={...watchView(result.view,student,new Date(clock()),packet.dial===1),accepted}
  if(!reply.lock&&packet.wantDeck===1&&student.watchDeck?.cards?.length){
   reply.cdeck={v:student.watchDeck.version,t:student.watchDeck.title,cards:student.watchDeck.cards}
  }
  if(!reply.lock&&packet.dial===1&&coach?.enabled){
   reply.model=true
   if(packet.ask){
    check(Array.isArray(packet.ask)&&packet.ask.length===3&&packet.ask.every(Number.isInteger))
    const [d,r,kind]=packet.ask
    const row=cards(student)[d]?.[r]
    check(row&&(kind===0||kind===1))
    reply.reply=coach.ask(row,kind===1)
   }
  }
  return reply
 }
 return {...hub,issue,join,exchange,clear(){tickets.clear();hub.clear()}}
}
