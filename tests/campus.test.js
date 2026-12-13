import test from 'node:test'
import assert from 'node:assert/strict'
import {createNetwork} from '../tools/sessions.mjs'
import {unique} from '../docs/recipes.js'
import {report} from '../docs/mistake-book.js'
import {blocked,effective,usage} from '../docs/campus.js'
import {ideas} from '../docs/inspiration.js'
function setup(){
 let now=Date.now()
 const network=createNetwork(()=>now)
 function connect(role,options={}){
  const token=network.join(network.issue({role,...options}))
  return (action,id=unique())=>network.exchange(token,{action,id})?.view
 }
 return {network,connect,advance(ms){now+=ms;network.tick()}}
}
test('一次性配对、过期、撤销和凭据隔离',()=>{
 const {network,advance}=setup()
 const ticket=network.issue({role:'school'})
 const token=network.join(ticket)
 assert.throws(()=>network.join(ticket))
 const {rev}=network.exchange(token)
 assert.equal(network.exchange(token,{since:rev}).view,undefined)
 assert.ok(!JSON.stringify(network.roster()).includes(token))
 network.revoke(network.roster().clients[0].id)
 assert.equal(network.exchange(token),null)
 const stale=network.issue({role:'parent'})
 advance(300001)
 assert.throws(()=>network.join(stale))
 const active=network.join(network.issue({role:'student'}))
 advance(14400001)
 assert.equal(network.exchange(active),null)
})
test('学校只有汇总，家长绑定单个孩子，教学与通知按班级隔离',()=>{
 const {connect}=setup()
 const c=connect('school'),t=connect('teacher'),f=connect('parent'),s=connect('student'),other=connect('student',{group:'c2'})
 assert.deepEqual(Object.keys(c()).sort(),['campus','classes'])
 assert.ok(!JSON.stringify(c()).includes('小禾'))
 assert.equal(f().people.length,1)
 assert.equal(t().people.length,12)
 assert.throws(()=>f({type:'class',mode:'english'}))
 assert.throws(()=>s({type:'pause',to:'all',value:true}))
 assert.throws(()=>t({type:'tcPlan',code:other().people[0].playCode,choice:'0'}))
 assert.throws(()=>s({type:'hold',category:'help'}))
 const note=c({type:'announce',topic:1,to:'c3'}).campus.news[0]
 assert.deepEqual(other().campus.news,[])
 assert.equal(s().campus.news[0].id,note.id)
 f({type:'ack',id:note.id});f({type:'ack',id:note.id})
 assert.equal(c().campus.news[0].receipts,1)
 c({type:'withdraw',id:note.id})
 assert.throws(()=>f({type:'ack',id:note.id}))
})
test('教师任务、家长陪练和作答跨设备同步，重试不重复入账',()=>{
 const {connect}=setup()
 const t=connect('teacher'),f=connect('parent'),s=connect('student'),w=connect('student',{device:'watch'})
 const kid=f().people[0],code=kid.playCode
 t({type:'tcPlan',choice:'1',target:'all',code})
 const task=s().people[0].tasks[0]
 s({type:'done',id:task.id,done:true})
 assert.equal(t().people.filter(p=>p.tasks[0].done).length,1)
 assert.equal(f().people[0].tasks[0].done,true)
 f({type:'roleFeedback',choice:'0',group:'topic0',topic:report(kid,'parent').groups[0]})
 assert.equal(s().people[0].responses[0].role,'parent')
 t({type:'tcFeedback',group:'topic0',topic:report(kid,'teacher').groups[0],choice:'1',code})
 const reply=w().people[0].responses[0]
 s({type:'corrected',id:reply.id})
 assert.equal(t().people[0].responses[0].done,true)
 const entry={type:'attempt',deck:'earth',mode:'meaning',row:2,ok:true},id=unique()
 w(entry,id);w(entry,id)
 assert.equal(s().people[0].logs.length,kid.logs.length+1)
 assert.equal(f().people[0].logs.at(-1).device,'watch')
 t({type:'class',mode:'math'})
 assert.throws(()=>s(entry))
 assert.throws(()=>w({...entry,mode:'times',deck:'decimal'}))
 s({...entry,mode:'times',deck:'decimal'})
 t({type:'class',mode:'closed'})
 assert.throws(()=>s(entry))
 t({type:'class',mode:'end'})
 assert.equal(w().classTry,null)
})
test('家庭限额与学校规则同时生效，按孩子合并计时，暂停后停止计费',()=>{
 const {advance,connect}=setup()
 const school=connect('school'),parent=connect('parent'),tablet=connect('student'),audio=connect('student',{device:'audio'})
 connect('student',{device:'watch'});connect('student',{device:'bear'})
 advance(1000)
 assert.equal(usage(parent().people[0]).screen,1)
 assert.equal(usage(parent().people[0]).sound,1)
 parent({type:'limits',screen:45,sound:20,games:true,create:true})
 school({type:'schoolPolicy',screen:15,create:false,games:true})
 const view=tablet(),cfg=effective(view,view.people[0])
 assert.equal(cfg.screen,15);assert.equal(cfg.create,false)
 parent({type:'device',device:'audio',value:true})
 assert.throws(()=>audio({type:'listen',deck:'earth'}))
 school({type:'pause',to:'c3',value:true})
 advance(2000)
 assert.equal(usage(parent().people[0]).screen,1)
 school({type:'pause',to:'c3',value:false})
 const p=parent().people[0]
 assert.ok(blocked(tablet(),p,'audio'))
 assert.equal(blocked(tablet(),p,'tablet'),'')
 parent({type:'limits',bed:'21:00',wake:'07:00',screen:45,sound:20})
 const kid=parent().people[0]
 assert.ok(blocked(tablet(),kid,'watch',new Date(2026,0,1,1)))
 assert.equal(blocked(tablet(),kid,'watch',new Date(2026,0,1,8)),'')
})
test('提交、审批、举报与撤回只在所选班级流转',()=>{
 const {connect}=setup()
 const t=connect('teacher'),s=connect('student'),peer=connect('student',{index:3}),other=connect('student',{group:'c2'})
 const work=unique()
 const id=s({type:'submit',project:ideas[0],work}).artworks[0].id
 assert.throws(()=>peer({type:'review',id,action:'approve'}))
 assert.equal(peer().artworks.length,0)
 t({type:'review',id,action:'approve'})
 assert.equal(peer().artworks[0].id,id)
 assert.equal(other().artworks.length,0)
 peer({type:'report',id,reason:'other'})
 assert.equal(peer().artworks.length,0)
 assert.equal(t().artworks[0].status,'reported')
 t({type:'review',id,action:'return'})
 s({type:'withdraw',id})
 assert.equal(t().artworks.some(x=>x.id===id),false)
})
