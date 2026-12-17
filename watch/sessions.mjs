// Keep the original pairing service authoritative for roles, time limits,
// action validation, revocation and duplicate submission handling.
import {createNetwork as createWebNetwork} from '../tools/sessions.mjs'
import {quiz,cards,subjects,watchView,version,watchLock} from './watch.mjs'

function check(ok){
 if(!ok)throw Error('请检查手表配对、题库版本和答题信息。')
}

export function createNetwork(clock=Date.now){
 const hub=createWebNetwork(clock)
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
   const {deck,mode,row,ok,self,answer}=action
   const subject=subjects.findIndex(([d])=>d===deck)
   const rows=subject<0?[]:cards(result.view.people[0])[subject]
   check(packet.version===version(result.view.people[0])&&action.type==='attempt'&&typeof self==='boolean'&&
    (mode===subjects[subject]?.[1]||(!self&&deck==='earth'&&mode==='listen'))&&Number.isInteger(row)&&row>=0&&row<rows.length&&typeof ok==='boolean'&&
    typeof id==='string'&&/^[a-f0-9]{16}$/.test(id))
   if(!self){
    const options=quiz(deck,rows,row).slice(0,3)
    check(options.includes(answer)&&ok===(answer===options[0]))
   }
   try{
    result=hub.exchange(token,{active,id,action:{type:'attempt',self,deck,mode,row,ok}})
    if(!result)return null
    accepted=true
   }catch(error){
    // A pause can arrive while a grade is in flight. A previously accepted
    // retry still succeeds through the shared session's deduplication.
    if(!watchLock(result.view,result.view.people[0],new Date(clock())))throw error
   }
  }
  return {...watchView(result.view,result.view.people[0],new Date(clock())),accepted}
 }
 return {...hub,issue,join,exchange,clear(){tickets.clear();hub.clear()}}
}
