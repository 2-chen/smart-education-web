import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHmac,createHash} from 'node:crypto'
import {createServer} from 'node:net'
import {once} from 'node:events'
import {createNetwork} from '../sessions.mjs'
import {upload} from '../windows/update.mjs'
import {cards,version,sprint,quiz} from '../watch.mjs'
import {demoClass,secondClass} from '../../docs/classdemo.js'

function setup(){
 const hub=createNetwork()
 const link=(role,device)=>hub.join(hub.issue({role,device}))
 const token=link('student','watch')
 const watch=(body={})=>hub.exchange(token,{watch:1,...body})
 const parent=link('parent')
 let n=0
 const send=(role,action)=>hub.exchange(role,{id:(++n).toString(16).padStart(16,'0'),action}).view
 const pause=value=>send(parent,{type:'device',device:'watch',value})
 const logs=()=>hub.exchange(parent).view.people[0].logs
 return {hub,watch,link,send,pause,logs}
}
test('实表使用固定题库，按绑定学生返回索引，不返回日志或作品',()=>{
 const {hub,watch,link}=setup()
 const r=watch()
 for(const room of [demoClass(),secondClass()])for(const p of room.people){
  assert.equal(version(p),r.version)
  assert.deepEqual(cards(p).map(d=>d.length),[16,64])
 }
 assert.ok(JSON.stringify(r).length<256)
 assert.equal(r.view,undefined)
 assert.equal(r.lock,'')
 assert.equal(r.next.length,2)
 assert.throws(()=>hub.exchange(link('parent'),{watch:1}))
 assert.throws(()=>hub.join(hub.issue({role:'student',device:'tablet'}),true))
})
test('自评写入同一学生，重发去重，题库版本和暂停状态生效',()=>{
 const {watch,logs,pause,send,link}=setup()
 const n=logs().length
 for(const [i,deck,mode] of [[0,'earth','meaning'],[1,'decimal','times']]){
  const {version,next}=watch()
  const action={type:'attempt',row:next[i][0],ok:i===0,self:true,deck,mode}
  const packet={action,id:'f'.repeat(15)+i,version}
  assert.throws(()=>watch({...packet,version:'bad'}))
  pause(true)
  assert.equal(watch(packet).accepted,false)
  assert.match(watch().lock,/家长/)
  assert.equal(watch().next,undefined)
  pause(false)
  assert.equal(watch(packet).accepted,true)
  assert.equal(watch(packet).accepted,true)
  assert.equal(logs().length,n+i+1)
  const last=logs().at(-1)
  assert.equal(last.mode,'self')
  assert.equal(last.device,'watch')
  assert.equal(last.deck,deck)
  assert.equal(last.ok,action.ok)
 }
 const teacher=link('teacher')
 send(teacher,{type:'class',mode:'math'})
 assert.match(watch().lock,/课堂/)
 send(teacher,{type:'class',mode:'end'})
 assert.equal(watch().lock,'')
 send(link('school'),{type:'pause',to:'all',value:true})
 assert.match(watch().lock,/学校/)
})
test('无线更新先鉴权再传数据，错误更新码不发送固件',async t=>{
 const image=Buffer.alloc(65537,7),code='FE123456ABCD'
 const received=[]
 const server=createServer(socket=>{
  let buffer=Buffer.alloc(0),ready=false
  socket.on('data',data=>{
   buffer=Buffer.concat([buffer,data])
   if(!ready&&buffer.length>=68){
    assert.equal(buffer.length,68)
    if(!createHmac('sha256',code).update(buffer.subarray(0,36)).digest().equals(buffer.subarray(36)))return socket.end('FAIL\n')
    assert.equal(buffer.readUInt32BE(),image.length)
    assert.ok(createHash('sha256').update(image).digest().equals(buffer.subarray(4,36)))
    buffer=Buffer.alloc(0);ready=true;socket.write('REA');socket.write('DY\n')
   }else if(ready&&buffer.length===image.length){
    received.push(buffer);socket.end('OK\n')
   }
  })
 })
 t.after(()=>server.close())
 server.listen(0,'127.0.0.1');await once(server,'listening')
 const send=key=>upload('127.0.0.1',key,image,server.address().port)
 await assert.rejects(send('FFFF FFFF FFFF'))
 assert.equal(received.length,0)
 await send('fe12 3456 abcd')
 assert.deepEqual(received,[image])
})
test('三题计划区分平板错题、手表错题和到期复习，并跳过未交卷记录',()=>{
 const p=demoClass().people[0]
 p.logs=[]
 const rows=cards(p)
 const add=(s,row,device,ok=false,partial=false)=>{
  const deck=s?'decimal':'earth'
  p.logs.push({deck,id:p.apps.find(a=>a.deck===deck).id,day:'2020-01-02',row:rows[s][row],ok,partial,device})
 }
 assert.deepEqual(sprint(p),[[0,0,0],[1,0,0],[0,1,0]])
 add(0,6,'tablet')
 add(0,6,'watch',true,true)
 add(1,63,'watch')
 add(1,20,'tablet',true)
 assert.deepEqual(sprint(p),[[0,6,1],[1,63,2],[1,20,3]])
 add(0,6,'watch',true)
 assert.deepEqual(sprint(p)[0],[1,63,2])
 assert.ok(!sprint(p).some(([,r,why])=>r===6&&why===1))
})
test('两套题每题三个不同选项，整数推导与网页答案一致',()=>{
 const [words,math]=cards(demoClass().people[0])
 for(const rows of [words,math])rows.forEach((row,i)=>{
  const [right,a,b,method]=quiz(rows===words?'earth':'decimal',rows,i)
  assert.equal(right,row[1])
  assert.equal(new Set([right,a,b]).size,3)
  if(rows===math)assert.equal(Number(method.split(' = ')[1])/100,Number(right))
 })
})
test('听音和数学选择题校验实际选项、拒绝越界，暂停重试不重复记分',()=>{
 const {watch,logs,pause}=setup()
 let n=logs().length
 for(const [deck,mode,answer,ok] of [['earth','listen','烟',true],['decimal','times','14.4',false],['earth','meaning','为什么',false]]){
  const action={type:'attempt',self:false,deck,mode,answer,ok,row:0}
  const packet={action,id:(n+1000).toString(16).padStart(16,'b'),version:watch().version}
  for(const change of [{ok:!ok},{row:99},{row:-1},{answer:'???'},{mode:'dict'},{answer:null}]){
   assert.throws(()=>watch({...packet,action:{...action,...change}}))
  }
  pause(true)
  assert.equal(watch().sprint,undefined)
  assert.equal(watch(packet).accepted,false)
  pause(false)
  assert.equal(watch(packet).accepted,true)
  assert.equal(watch(packet).accepted,true)
  assert.equal(logs().length,++n)
  assert.equal(logs().at(-1).mode,mode)
  assert.equal(logs().at(-1).ok,ok)
 }
})
test('表盘按配对台本地日期计算进度，暂停时不返回学习统计',()=>{
 const {watch,pause,logs}=setup()
 const now=new Date()
 const r=watch({dial:1})
 assert.equal(r.date,now.getFullYear()*10000+(now.getMonth()+1)*100+now.getDate())
 assert.equal(watch().progress,undefined)
 assert.equal(r.progress.length,4)
 assert.ok(r.progress[0]<=r.progress[1]&&r.progress[1]>0)
 assert.ok(r.progress[2]>=1&&r.progress[3]<=8191)
 const action={type:'attempt',row:0,self:false,deck:'earth',mode:'meaning',answer:'烟',ok:true,hint:true}
 const next=watch({dial:1,id:'acdd1024acdd1024',version:r.version,action})
 assert.equal(next.progress[2],r.progress[2])
 assert.equal(logs().at(-1).usedHint,true)
 pause(true)
 assert.equal(watch({dial:1}).progress,undefined)
 assert.equal(watch({dial:1}).date,r.date)
})
test('本机模型须主动启用，只使用内置题目，重复轮询共用一次生成，管控时禁止调用',async()=>{
 const {tutor}=await import('../tutor.mjs')
 const calls=[]
 const engine=tutor(async(url,options)=>{
  assert.ok(url.startsWith('http://127.0.0.1:11434/api/'))
  if(url.endsWith('tags'))return Response.json({models:[{name:'qwen2.5:1.5b'}]})
  calls.push(JSON.parse(options.body))
  return Response.json({response:'先把两个因数都扩大十倍。'})
 })
 const hub=createNetwork(Date.now,engine)
 const token=hub.join(hub.issue({role:'student',device:'watch'}))
 const ask=()=>hub.exchange(token,{watch:1,dial:1,ask:[1,0,0],message:'此处有私人信息'})
 assert.equal(ask().model,undefined)
 assert.ok(await engine.enable(true))
 assert.equal(ask().reply,'')
 assert.equal(ask().reply,'')
 await new Promise(resolve=>setImmediate(resolve))
 assert.match(ask().reply,/十倍/)
 assert.equal(calls.length,1)
 assert.match(calls[0].prompt,/2.4 × 0.6/)
 assert.doesNotMatch(calls[0].prompt,/私人信息/)
 assert.throws(()=>hub.exchange(token,{watch:1,dial:1,ask:[0,999,1]}))
 const parent=hub.join(hub.issue({role:'parent'}))
 hub.exchange(parent,{id:'1234567890123456',action:{type:'device',device:'watch',value:true}})
 assert.equal(ask().reply,undefined)
 assert.equal(ask().model,undefined)
 assert.equal(calls.length,1)
 await engine.enable(false)
 assert.equal(engine.ask(['a','b'],false),'')
})

test('P0: 校园通知、家校任务、手表标疑留到平板、亲子讲解与家长点赞全链路打通',()=>{
 const {watch,link,send}=setup()
 const school=link('school'),teacher=link('teacher'),parent=link('parent'),tablet=link('student','tablet')
 // 1. School notice -> Watch dial -> Watch ackNotice -> School receipt +1
 const note=send(school,{type:'announce',to:'c3',topic:2}).campus.news[0]
 const kidCode=send(parent,{type:'rolePlan',choice:'1'}).people[0].playCode
 send(teacher,{type:'tcPlan',code:kidCode,choice:'0'})
 let d=watch({dial:1})
 assert.equal(d.notice[0],note.id)
 assert.equal(d.notice[1],'课间护眼提醒')
 assert.ok(d.task&&d.task[1]==='老师')
 assert.equal(watch({dial:1,id:'a'.repeat(16),action:{type:'ackNotice',id:note.id}}).accepted,true)
 assert.equal(watch({dial:1,id:'b'.repeat(16),action:{type:'done',id:d.task[0],done:true}}).accepted,true)
 // Duplicate ack must not double count
 assert.equal(watch({dial:1,id:'a'.repeat(16),action:{type:'ackNotice',id:note.id}}).accepted,true)
 assert.equal(send(school,{type:'pause',to:'c2',value:false}).campus.news[0].receipts,1)
 assert.equal(watch({dial:1}).notice,undefined)
 // 2. Watch flag -> Tablet & Parent see it -> Tablet resolves it
 const ver=watch().version
 assert.equal(watch({dial:1,version:ver,id:'c'.repeat(16),action:{type:'flag',deck:'decimal',row:0}}).accepted,true)
 assert.equal(watch({dial:1}).flags,1)
 const tView=send(tablet,{type:'listen',deck:'earth'})
 assert.equal(tView.people[0].watchFlags.length,1)
 assert.equal(tView.people[0].watchFlags[0].resolved,false)
 const flagId=tView.people[0].watchFlags[0].id
 send(tablet,{type:'resolveFlag',id:flagId})
 assert.equal(watch({dial:1}).flags,undefined)
 // 3. Watch teachDone -> Parent sees & praises -> Watch sees praise & marks seen
 assert.equal(watch({dial:1,version:ver,id:'d'.repeat(16),action:{type:'teachDone',deck:'earth',row:0}}).accepted,true)
 const teachLog=send(parent,{type:'limits',screen:45,sound:60,games:true,create:true}).people[0].teachLogs[0]
 assert.equal(teachLog.praised,false)
 send(parent,{type:'praise',choice:0,teachId:teachLog.id})
 d=watch({dial:1})
 assert.equal(d.praise[1],'家长')
 assert.equal(d.praise[2],'讲得真清楚！')
 assert.equal(watch({dial:1,id:'e'.repeat(16),action:{type:'seenPraise',id:d.praise[0]}}).accepted,true)
 assert.equal(watch({dial:1}).praise,undefined)
})

test('P1: SAIL Studio 自定义小工具推送到手表、安全校验、手表作答与积分兑换益智时长',async()=>{
 const {extractWatchDeck,validateWatchDeck}=await import('../../docs/watch-deck.js')
 const {inspect}=await import('../../docs/guardian.js')
 const {watch,link,send}=setup()
 const tablet=link('student','tablet'),parent=link('parent')
 // Guardian blocks unsafe custom content
 assert.throws(()=>validateWatchDeck({title:'同学颜值排名',cards:[['谁最丑','张三','李四','王五','提示']]},inspect))
 // Extract from Studio project and push from tablet to watch
 const project={
  title:'环保小测验',
  lines:[
   'page|main|环保闯关',
   'ask|smoke 的中文是？|烟|想一想工厂烟囱',
   'ask|dirty 的中文是？|脏的|和 clean 相反',
   'ask|plant 的中文是？|种植|种一棵树'
  ]
 }
 const deck=extractWatchDeck(project)
 assert.equal(deck.cards.length,3)
 send(tablet,{type:'pushWatchDeck',title:deck.title,cards:deck.cards})
 const meta=watch({dial:1})
 assert.equal(meta.cver,deck.version)
 assert.equal(meta.ctitle,'环保小测验')
 assert.equal(meta.ccnt,3)
 const fetched=watch({dial:1,wantDeck:1})
 assert.equal(fetched.cdeck.v,deck.version)
 assert.equal(fetched.cdeck.cards.length,3)
 // Watch submits custom card attempt + focus timer (15m => +30 pts)
 assert.equal(watch({dial:1,id:'1'.repeat(16),action:{type:'customAttempt',deckVer:deck.version,index:0,ok:true}}).accepted,true)
 assert.equal(watch({dial:1,id:'2'.repeat(16),action:{type:'focus',minutes:15}}).accepted,true)
 const ptsView=watch({dial:1})
 assert.equal(ptsView.pts,32)
 // Redeem 30 pts for 5 min puzzle time on tablet
 const afterRedeem=send(tablet,{type:'redeemPoints'})
 assert.equal(afterRedeem.people[0].play.bonus,300)
 assert.equal(afterRedeem.people[0].sailPoints.total,2)
 // Disabling games blocks redemption
 assert.equal(watch({dial:1,id:'3'.repeat(16),action:{type:'focus',minutes:15}}).accepted,true)
 send(parent,{type:'limits',screen:45,sound:60,games:false,create:true})
 assert.throws(()=>send(tablet,{type:'redeemPoints'}))
})

test('P2: 本地 JSON 持久化跨重启保留学情、小工具与积分，支持重置',async()=>{
 const {tmpdir}=await import('node:os')
 const {join}=await import('node:path')
 const {unlinkSync,existsSync}=await import('node:fs')
 const storePath=join(tmpdir(),'sail-persist-test-'+Date.now()+'.json')
 try{
  const hub1=createNetwork(Date.now,null,{storePath})
  const w1=hub1.join(hub1.issue({role:'student',device:'watch'}))
  const t1=hub1.join(hub1.issue({role:'student',device:'tablet'}))
  const p1=hub1.join(hub1.issue({role:'parent'}))
  const ver=hub1.exchange(w1,{watch:1}).version
  hub1.exchange(t1,{id:'4'.repeat(16),action:{type:'pushWatchDeck',title:'古诗卡',cards:[['床前明月光','疑是地上霜','举头望明月','低头思故乡','李白静夜思']]}})
  hub1.exchange(w1,{watch:1,dial:1,version:ver,id:'5'.repeat(16),action:{type:'flag',deck:'earth',row:1}})
  hub1.exchange(w1,{watch:1,dial:1,id:'6'.repeat(16),action:{type:'focus',minutes:10}})
  assert.ok(existsSync(storePath))
  // Simulate full server restart with new createNetwork pointing to same storePath
  const hub2=createNetwork(Date.now,null,{storePath})
  const w2=hub2.join(hub2.issue({role:'student',device:'watch'}))
  const resumed=hub2.exchange(w2,{watch:1,dial:1})
  assert.equal(resumed.ctitle,'古诗卡')
  assert.equal(resumed.flags,1)
  assert.equal(resumed.pts,20)
  // Reset restores clean demo state
  hub2.resetData()
  const fresh=hub2.exchange(w2,{watch:1,dial:1})
  assert.equal(fresh.ctitle,undefined)
  assert.equal(fresh.flags,undefined)
  assert.equal(fresh.pts,undefined)
 }finally{
  if(existsSync(storePath))unlinkSync(storePath)
 }
})
