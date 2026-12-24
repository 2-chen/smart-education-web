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

test('v7: 温和航海连胜、护航冻结卡自动保连胜与积分兑换护航卡',async()=>{
 const {touchStreak,streakState,awardPoints,buyFreeze}=await import('../../docs/reward.js')
 const kid={}
 // Day 1 -> 3 consecutive days earns extra freeze up to cap 2
 assert.equal(touchStreak(kid,'2026-06-01').days,1)
 assert.equal(touchStreak(kid,'2026-06-02').days,2)
 const day3=touchStreak(kid,'2026-06-03')
 assert.equal(day3.days,3)
 assert.equal(day3.freezes,2)
 // Skip 2026-06-04 -> opening on 2026-06-05 auto-consumes 1 freeze to preserve streak
 const saved=streakState(kid,'2026-06-05')
 assert.equal(saved.days,3)
 assert.equal(saved.freezes,1)
 assert.equal(saved.shieldedDay,'2026-06-05')
 assert.equal(touchStreak(kid,'2026-06-05').days,4)
 // Buy freeze with 20 Sail Points
 awardPoints(kid,20)
 assert.equal(buyFreeze(kid),2)
 assert.throws(()=>buyFreeze(kid)) // Already at max 2
 // Live watch dial exposes streak tuple
 const {watch}=setup()
 const ver=watch().version
 assert.equal(watch({dial:1,version:ver,id:'7'.repeat(16),action:{type:'focus',minutes:10}}).accepted,true)
 const d=watch({dial:1})
 assert.equal(d.streak[0],1)
 assert.equal(d.streak[1],1)
 assert.ok(d.streak[2]>=1)
})

test('v7: 离线优先队列批量补传 batch、幂等去重、本地作息策略与暂停安全拦截',()=>{
 let now=new Date(2026,4,20,20,0).getTime()
 const hub=createNetwork(()=>now)
 const link=(role,device)=>hub.join(hub.issue({role,device}))
 const token=link('student','watch'),parent=link('parent')
 const watch=(body={})=>hub.exchange(token,{watch:1,...body})
 let seq=0
 const send=(role,action)=>hub.exchange(role,{id:(++seq).toString(16).padStart(16,'0'),action}).view
 const pause=value=>send(parent,{type:'device',device:'watch',value})
 const logs=()=>hub.exchange(parent).view.people[0].logs
 send(parent,{type:'limits',screen:45,sound:60,bed:'21:30',wake:'07:00',games:true,create:true})
 const d=watch({dial:1})
 assert.deepEqual(d.policy.slice(0,2),[21*60+30,7*60])
 assert.ok(d.policy[2]>0)
 const ver=d.version,before=logs().length
 const batch=[
  {id:'aa00000000000001',version:ver,action:{type:'attempt',deck:'earth',mode:'meaning',row:0,self:false,answer:'烟',ok:true}},
  {id:'aa00000000000002',version:ver,action:{type:'flag',deck:'decimal',row:0}},
  {id:'aa00000000000003',version:ver,action:{type:'focus',minutes:5}},
 ]
 // Locked watch must not consume offline batch
 pause(true)
 const blockedReply=watch({dial:1,batch})
 assert.deepEqual(blockedReply.batchAck,[])
 assert.equal(logs().length,before)
 // Unlock -> replays batch cleanly and deduplicates on retry
 pause(false)
 const okReply=watch({dial:1,batch})
 assert.deepEqual(okReply.batchAck,['aa00000000000001','aa00000000000002','aa00000000000003'])
 assert.equal(logs().length,before+1)
 assert.equal(okReply.flags,1)
 assert.equal(okReply.pts,12)
 // Retry same batch -> idempotent, zero double scoring
 const retryReply=watch({dial:1,batch})
 assert.deepEqual(retryReply.batchAck,['aa00000000000001','aa00000000000002','aa00000000000003'])
 assert.equal(logs().length,before+1)
 assert.equal(retryReply.pts,12)
 // Advance into bedtime 22:00 -> locked and batch rejected
 now=new Date(2026,4,20,22,0).getTime()
 assert.match(watch({dial:1}).lock,/休息时间/)
 assert.deepEqual(watch({dial:1,batch:[{id:'aa00000000000004',version:ver,action:{type:'focus',minutes:5}}]}).batchAck,[])
})

test('v7: 苏格拉底错因启发式 AI 讲解只使用内置干扰项，拒绝非法槽位',async()=>{
 const {tutor}=await import('../tutor.mjs')
 const prompts=[]
 const engine=tutor(async(url,options)=>{
  if(url.endsWith('tags'))return Response.json({models:[{name:'qwen2.5:1.5b'}]})
  prompts.push(JSON.parse(options.body).prompt)
  return Response.json({response:'2.4 和 0.6 一共有几位小数呢？对比一下 14.4 看看小数点。'})
 })
 await engine.enable(true)
 const hub=createNetwork(Date.now,engine)
 const token=hub.join(hub.issue({role:'student',device:'watch'}))
 // Slot 1 of decimal row 0 (2.4 × 0.6 = 1.44) is distractor 14.4
 hub.exchange(token,{watch:1,dial:1,ask:[1,0,0,1]})
 await new Promise(resolve=>setImmediate(resolve))
 const reply=hub.exchange(token,{watch:1,dial:1,ask:[1,0,0,1]}).reply
 assert.match(reply,/14\.4/)
 assert.equal(prompts.length,1)
 assert.match(prompts[0],/错选了「14\.4」/)
 // Reject invalid wrongSlot (0 is correct answer, 3 is out of range)
 assert.throws(()=>hub.exchange(token,{watch:1,dial:1,ask:[1,0,0,0]}))
 assert.throws(()=>hub.exchange(token,{watch:1,dial:1,ask:[1,0,0,3]}))
})

test('v8: 教师端全班手表热点推题、审核通过作品推全班手表、班级隔离与教师表扬',()=>{
 const hub=createNetwork()
 const join=(role,opts={})=>hub.join(hub.issue({role,...opts}))
 const teacher=join('teacher'),s0=join('student',{index:0,device:'tablet'}),w0=join('student',{index:0,device:'watch'})
 const w1=join('student',{index:1,device:'watch'}),otherW=join('student',{group:'c2',index:0,device:'watch'})
 let n=0
 const send=(tok,action)=>hub.exchange(tok,{id:(++n).toString(16).padStart(16,'0'),action})
 // Student cannot call tcPushDeck
 assert.throws(()=>send(s0,{type:'tcPushDeck',title:'越权卡',cards:[['a','b','c','d','e']]}))
 // Teacher pushes hotspot warm-up deck to entire c3 class
 const res=send(teacher,{type:'tcPushDeck',title:'课前3分钟热点热身',cards:[['2.4 × 0.6','1.44','14.4','0.144','小数点移两位']]})
 assert.match(res.message,/全班/)
 assert.equal(hub.exchange(w0,{watch:1,dial:1}).ctitle,'课前3分钟热点热身')
 assert.equal(hub.exchange(w1,{watch:1,dial:1}).ctitle,'课前3分钟热点热身')
 assert.equal(hub.exchange(otherW,{watch:1,dial:1}).ctitle,undefined)
 // Student submits Studio artwork -> Teacher approves -> Teacher pushes artwork to all c3 watches
 const artRes=send(s0,{type:'submit',work:'deadbeef12345678',project:{title:'英语环保冲刺',theme:'berry',icon:'🌱',lines:['page|main|冲刺','ask|clean 的意思|干净的|和 dirty 相反','ask|smoke 的意思|烟|工厂烟囱']}})
 const artId=artRes.view.artworks[0].id
 assert.throws(()=>send(teacher,{type:'tcPushDeck',artworkId:artId})) // Not approved yet
 send(teacher,{type:'review',id:artId,action:'approve'})
 send(teacher,{type:'tcPushDeck',artworkId:artId})
 assert.equal(hub.exchange(w1,{watch:1,dial:1}).ctitle,'英语环保冲刺')
 // Teacher praises student 0 -> arrives on watch
 const kidCode=hub.exchange(teacher).view.people[0].playCode
 send(teacher,{type:'praise',code:kidCode,choice:2})
 const praised=hub.exchange(w0,{watch:1,dial:1})
 assert.equal(praised.praise[1],'老师')
 assert.equal(praised.praise[2],'认真思考的样子很棒！')
})

test('v8: 元认知信心校准 conf 识别“错觉掌握”，模糊答对提前拉回复习队列',async()=>{
 const {today}=await import('../../docs/model.js')
 const {watch,logs}=setup()
 const ver=watch().version
 // Invalid conf/ok combinations must be rejected
 assert.throws(()=>watch({version:ver,id:'cc00000000000001',action:{type:'attempt',deck:'earth',mode:'meaning',row:0,self:false,answer:'烟',ok:true,conf:0}}))
 assert.throws(()=>watch({version:ver,id:'cc00000000000002',action:{type:'attempt',deck:'earth',mode:'meaning',row:0,self:false,answer:'为什么',ok:false,conf:2}}))
 // Slow/hesitant correct answer (conf: 1) -> stored and kept as priority review (reason=3) in sprint
 const p=demoClass().people[0]
 p.logs=[]
 const rows=cards(p)
 const todayStr=today()
 // Answer row 0 correctly today with conf=1 (hesitant -> illusion of competence)
 p.logs.push({deck:'earth',id:p.apps.find(a=>a.deck==='earth').id,day:todayStr,row:rows[0][0],ok:true,conf:1,device:'watch'})
 assert.ok(sprint(p).some(([s,r,why])=>s===0&&r===0&&why===3))
 // Answer row 0 fluently today with conf=2 -> no longer flagged hesitant
 p.logs.push({deck:'earth',id:p.apps.find(a=>a.deck==='earth').id,day:todayStr,row:rows[0][0],ok:true,conf:2,device:'watch'})
 assert.ok(!sprint(p).some(([s,r,why])=>s===0&&r===0&&why===3))
 // Live watch attempt persists conf=1 on student log
 assert.equal(watch({version:ver,id:'cc00000000000003',action:{type:'attempt',deck:'earth',mode:'meaning',row:0,self:false,answer:'烟',ok:true,conf:1}}).accepted,true)
 assert.equal(logs().at(-1).conf,1)
})

test('v9: 离线自定义小工具版本漂移容错（最近3版正常入账，超期版本不阻塞队列）',()=>{
 const {watch,logs,link,send}=setup()
 const tablet=link('student','tablet'),teacher=link('teacher')
 // Push v1 custom deck to student
 send(tablet,{type:'pushWatchDeck',title:'旧版词卡',cards:[['smoke','烟','树','河','环保词']]})
 const v1=watch({dial:1}).cver
 // Teacher pushes newer class deck v2 -> v1 moves into watchDeckHistory
 send(teacher,{type:'tcPushDeck',title:'新版课堂热身',cards:[['clean','干净','脏','烟','反义词']]})
 const v2=watch({dial:1}).cver
 assert.notEqual(v1,v2)
 const before=logs().length
 // Offline batch has: 1) v1 historical customAttempt, 2) ancient expired customAttempt, 3) valid focus
 const reply=watch({dial:1,batch:[
  {id:'dd00000000000001',action:{type:'customAttempt',deckVer:v1,index:0,ok:true}},
  {id:'dd00000000000002',action:{type:'customAttempt',deckVer:'00000000',index:0,ok:true}},
  {id:'dd00000000000003',action:{type:'focus',minutes:5}}
 ]})
 assert.deepEqual(reply.batchAck,['dd00000000000001','dd00000000000002','dd00000000000003'])
 assert.equal(logs().length,before+1)
 assert.equal(logs().at(-1).name,'旧版词卡')
 assert.equal(reply.pts,12) // +2 from v1 attempt + 10 from 5m focus
})

test('v9: 家长无焦虑成长周报生成与学校端教育部2025匿名习惯健康汇总',async()=>{
 const {weeklyDigest,digestHtml}=await import('../../docs/digest.js')
 const {watch,link,send}=setup()
 const school=link('school'),parent=link('parent')
 const ver=watch().version
 assert.equal(watch({dial:1,version:ver,id:'ee00000000000001',action:{type:'flag',deck:'decimal',row:0}}).accepted,true)
 assert.equal(watch({dial:1,version:ver,id:'ee00000000000002',action:{type:'teachDone',deck:'earth',row:0}}).accepted,true)
 assert.equal(watch({dial:1,version:ver,id:'ee00000000000003',action:{type:'focus',minutes:10}}).accepted,true)
 // School overview gets anonymous health metrics without any student PII
 const schoolView=send(school,{type:'pause',to:'c2',value:false})
 const c3=schoolView.classes.find(c=>c.id==='c3')
 assert.equal(c3.watchFlags,1)
 assert.equal(c3.teachCount,1)
 assert.ok(c3.focusMins>=10)
 assert.ok(!JSON.stringify(schoolView).includes('小禾'))
 // Parent weekly digest computes anxiety-free highlight & printable HTML
 const pView=send(parent,{type:'praise',choice:0})
 const kid=pView.people[0]
 const d=weeklyDigest(kid,pView)
 assert.equal(d.openFlags,1)
 assert.equal(d.teachCount,1)
 assert.ok(d.focusMins>=10)
 assert.match(d.nextStep,/手表带回/)
 const html=digestHtml(kid,pView)
 assert.match(html,/SAIL 无焦虑成长周报/)
 assert.doesNotMatch(html,/排名第/)
})

test('v10: 手表电量与离线积压遥测上报、非法遥测拦截与五年级自然拼读音节拆分',async()=>{
 const {phonicsChunks,phonicsHint}=await import('../../docs/phonics.js')
 const {tutor}=await import('../tutor.mjs')
 // 1. Telemetry reporting and validation
 const {hub,watch}=setup()
 watch({dial:1,tel:[14,0,3]})
 const client=hub.roster().clients.find(c=>c.device==='watch')
 assert.deepEqual(client.telemetry,{battery:14,charging:false,queued:3})
 watch({dial:1,tel:[85,1,0]})
 assert.deepEqual(hub.roster().clients.find(c=>c.device==='watch').telemetry,{battery:85,charging:true,queued:0})
 assert.throws(()=>watch({dial:1,tel:[150,0,0]}))
 assert.throws(()=>watch({dial:1,tel:[50,2,0]}))
 // 2. Phonics syllabification for curated Grade 5 words & fallback heuristic
 assert.equal(phonicsChunks('recycle'),'re · cy · cle')
 assert.equal(phonicsChunks('natural resources'),'nat · u · ral  re · sour · ces')
 assert.match(phonicsHint('factory'),/fac · to · ry/)
 assert.ok(phonicsChunks('remember').includes('·'))
 // 3. Tutor injects grounded phonics anchor for English cards
 const prompts=[]
 const engine=tutor(async(url,options)=>{
  if(url.endsWith('tags'))return Response.json({models:[{name:'qwen2.5:1.5b'}]})
  prompts.push(JSON.parse(options.body).prompt)
  return Response.json({response:'把 recycle 拆成 re-cy-cle 来记。'})
 })
 await engine.enable(true)
 engine.ask(['recycle','回收利用'],false)
 await new Promise(resolve=>setImmediate(resolve))
 assert.match(prompts[0],/re · cy · cle/)
})

test('v11: 班级课表自动锁表与下课恢复、离线课节窗口 cwin 下发与临时下课豁免',()=>{
 // 2026-05-18 is a Monday
 let now=new Date(2026,4,18,8,0).getTime()
 const hub=createNetwork(()=>now)
 const link=(role,device)=>hub.join(hub.issue({role,device}))
 const teacher=link('teacher'),watchTok=link('student','watch')
 const watch=(body={})=>hub.exchange(watchTok,{watch:1,...body})
 let seq=0
 const send=(tok,action)=>hub.exchange(tok,{id:(++seq).toString(16).padStart(16,'0'),action})
 send(teacher,{type:'tcSchedule',text:'周一 08:10-08:50 数学\n周一 09:00-09:40 英语'})
 // 08:00 before class -> unlocked, next class window [490, 530] pushed for offline RTC guard
 const pre=watch({dial:1})
 assert.equal(pre.lock,'')
 assert.deepEqual(pre.cwin,[490,530])
 // 08:20 during scheduled Math -> auto-locked without manual teacher button!
 now=new Date(2026,4,18,8,20).getTime()
 assert.match(watch({dial:1}).lock,/课堂进行中 · 数学/)
 // Teacher grants early break -> unlocked immediately at 08:25
 now=new Date(2026,4,18,8,25).getTime()
 send(teacher,{type:'class',mode:'end'})
 assert.equal(watch({dial:1}).lock,'')
 // 09:10 second period English -> auto-locked again!
 now=new Date(2026,4,18,9,10).getTime()
 assert.match(watch({dial:1}).lock,/课堂进行中 · 英语/)
 // 09:45 after bell -> auto-unlocked!
 now=new Date(2026,4,18,9,45).getTime()
 assert.equal(watch({dial:1}).lock,'')
})

test('v11: 亲子共同调节——自主学习微契约守约奖励与屏幕到点礼貌申请延时',()=>{
 let now=new Date(2026,4,18,16,0).getTime()
 const hub=createNetwork(()=>now)
 const link=(role,device)=>hub.join(hub.issue({role,device}))
 const parent=link('parent'),tablet=link('student','tablet'),watchTok=link('student','watch')
 const watch=(body={})=>hub.exchange(watchTok,{watch:1,...body})
 let seq=0
 const send=(tok,action)=>hub.exchange(tok,{id:(++seq).toString(16).padStart(16,'0'),action})
 // 1. Student sets pact choice 1 (主动讲 1 道题给家人听) -> completes teachDone on watch -> +10 + 8 = 18 pts
 send(tablet,{type:'setPact',choice:1})
 const ver=watch().version
 assert.equal(watch({dial:1,version:ver,id:'ff00000000000001',action:{type:'teachDone',deck:'earth',row:0}}).accepted,true)
 const pView=send(parent,{type:'limits',screen:5,sound:60,games:true,create:true}).view
 assert.equal(pView.people[0].pact.done,true)
 assert.equal(pView.people[0].sailPoints.total,18)
 // 2. Exhaust 5-min screen limit (105 ticks * 3s max per tick >= 300s)
 for(let i=0;i<105;i++){
  now+=3000
  hub.exchange(tablet,{active:true})
 }
 assert.equal(watch({dial:1}).lock,'今天的屏幕时间已用完')
 // Student politely requests +10 min even while screen-time-locked (once per day)
 send(tablet,{type:'requestTime',choice:0})
 assert.throws(()=>send(tablet,{type:'requestTime',choice:1}))
 // Parent approves -> watch immediately unlocks and receives warm encouragement!
 send(parent,{type:'replyTimeRequest',decision:'approve'})
 const unlocked=watch({dial:1})
 assert.equal(unlocked.lock,'')
 assert.match(unlocked.praise[2],/延长 10 分钟/)
})

test('v11: 五年级数学数感与数量级直觉（缩放陷阱诊断与 AI 讲题锚点）',async()=>{
 const {magnitudeHint,diagnoseMagnitude}=await import('../../docs/number-sense.js')
 const {diagnosis}=await import('../../docs/mistake-book.js')
 const {tutor}=await import('../tutor.mjs')
 assert.match(magnitudeHint('2.4 × 0.6'),/比 2\.4 小/)
 assert.match(magnitudeHint('7.5 ÷ 0.5'),/比 7\.5 更大/)
 assert.match(magnitudeHint('3.8 × 4.2'),/16 附近/)
 assert.match(diagnoseMagnitude('2.4 × 0.6','1.44','14.4'),/不可能比 2\.4 还大/)
 assert.match(diagnosis({type:'math',deck:'decimal',row:['2.4 × 0.6','1.44'],response:'14.4'}),/数感自检/)
 const prompts=[]
 const engine=tutor(async(url,options)=>{
  if(url.endsWith('tags'))return Response.json({models:[{name:'qwen2.5:1.5b'}]})
  prompts.push(JSON.parse(options.body).prompt)
  return Response.json({response:'0.6 不到 1，乘出来应该比 2.4 小哦。'})
 })
 await engine.enable(true)
 engine.ask(['2.4 × 0.6','1.44'],false,'14.4')
 await new Promise(resolve=>setImmediate(resolve))
 assert.match(prompts[0],/数感自检/)
})

test('v12: 纸笔与平板错题同构变式微题生成及一键上腕闭环',async()=>{
 const {generateMathVariants,buildMistakeWatchDeck}=await import('../../docs/variants.js')
 const {entries}=await import('../../docs/mistake-book.js')
 const {makeApp,record}=await import('../../docs/model.js?v=school2')

 // 1. Decimal < 1 multiplication variants preserve < 1 multiplier & exact scaled arithmetic
 const mulVars=generateMathVariants('2.4 × 0.6',2)
 assert.equal(mulVars.length,2)
 assert.notEqual(mulVars[0][0],'2.4 × 0.6')
 assert.notEqual(mulVars[0][0],mulVars[1][0])
 for(const [expr,ans,tip] of mulVars){
  const [a,,b]=expr.split(' ')
  assert.ok(Number(b)>0&&Number(b)<1,'preserves <1 scaling factor')
  assert.ok(!ans.includes('000000'),'no IEEE-754 float artefacts')
  assert.ok(Math.abs(Number(a)*Number(b)-Number(ans))<1e-9)
  assert.match(tip,/数感预判/)
 }

 // 2. Decimal < 1 division variants guarantee terminating exact quotient & < 1 divisor
 const divVars=generateMathVariants('1.44 ÷ 0.6',2)
 assert.equal(divVars.length,2)
 for(const [expr,ans,tip] of divVars){
  const [a,,b]=expr.split(' ')
  assert.ok(Number(b)>0&&Number(b)<1,'preserves <1 divisor')
  assert.ok(Math.abs(Number(a)/Number(b)-Number(ans))<1e-9,'exact terminating quotient')
  assert.ok(Number(ans)>Number(a),'quotient greater than dividend')
  assert.match(tip,/更大/)
 }

 // 3. Decimal subtraction preserves tenths borrow
 const subVars=generateMathVariants('3.4 − 1.7',2)
 assert.equal(subVars.length,2)
 for(const [expr,ans] of subVars){
  const [a,,b]=expr.split(' ')
  assert.ok(Number(a)>Number(b))
  assert.ok(Math.abs(Number(a)-Number(b)-Number(ans))<1e-9)
 }

 // 4. Paper homework mistake + watch-flagged item -> buildMistakeWatchDeck -> Watch sync & customAttempt
 const {watch,hub,link,send}=setup()
 const tablet=link('student','tablet')
 const studentView=structuredClone(hub.exchange(tablet,{}).view.people[0])
 // Simulate paper homework mistake added via capture.js
 studentView.paperDeck='paper-1'
 studentView.decks['paper-1']={type:'cards',name:'纸面错题',rows:[['1.44 ÷ 0.6','2.4','被除数和除数小数点同时右移一位']]}
 record(studentView,makeApp('cards',{id:'paper-1',name:'纸面错题',deck:'paper-1',mode:'write'}),
  ['1.44 ÷ 0.6','2.4','被除数和除数小数点同时右移一位'],false,'write',false,
  {external:true,course:'数学',skill:'小数除法',subject:'cards',response:'24'})
 studentView.watchFlags=[{id:'wf1',deck:'earth',row:['recycle','回收利用','We recycle paper.'],label:'recycle',day:'2026-05-18',resolved:false}]

 const deckData=buildMistakeWatchDeck(studentView,entries(studentView))
 assert.ok(deckData&&deckData.cards.length>=3)
 assert.ok(deckData.cards.some(c=>c[0]==='recycle'&&c[1]==='回收利用'))
 assert.ok(deckData.cards.some(c=>c[0]==='1.44 ÷ 0.6'&&c[1]==='2.4'))
 assert.ok(deckData.cards.some(c=>c[0].startsWith('[变式] ')),'interleaves isomorphic math variant')
 for(const card of deckData.cards){
  assert.equal(new Set([card[1],card[2],card[3]]).size,3,'three distinct options per watch card')
  assert.ok(card[4].length>0,'non-empty hint prevents cross-card digit concatenation')
 }

 // Push mistake+variant deck to paired Watch and complete practice
 send(tablet,{type:'pushWatchDeck',title:deckData.title,cards:deckData.cards})
 const pulled=watch({dial:1,wantDeck:1})
 assert.equal(pulled.cdeck.t,'错题与变式微练')
 assert.equal(pulled.cdeck.cards.length,deckData.cards.length)
 const practiced=watch({dial:1,id:'2222222222222222',action:{type:'customAttempt',deckVer:pulled.cdeck.v,index:0,ok:true}})
 assert.equal(practiced.accepted,true)
})

test('v12: 屏幕时长耗尽后小帆玩偶音响与耳机独立无屏听练分流',()=>{
 let now=new Date(2026,4,18,19,0).getTime()
 const hub=createNetwork(()=>now)
 const link=(role,device)=>hub.join(hub.issue({role,device}))
 const parent=link('parent')
 const tablet=link('student','tablet')
 const bear=link('student','bear')
 const earphones=link('student','audio')
 const watchTok=link('student','watch')
 const watch=(body={})=>hub.exchange(watchTok,{watch:1,...body})

 // Set screen limit = 5 min, sound limit = 20 min
 hub.exchange(parent,{id:'a000000000000001',action:{type:'limits',screen:5,sound:20,create:true,games:true,bed:'',wake:''}})
 for(let i=0;i<105;i++){
  now+=3000
  hub.exchange(tablet,{active:true})
 }
 // Screen devices (Watch & Tablet) are now locked for eye protection
 assert.equal(watch({dial:1}).lock,'今天的屏幕时间已用完')
 assert.throws(()=>hub.exchange(tablet,{id:'a000000000000002',action:{type:'attempt',deck:'earth',mode:'meaning',row:0,ok:true,hint:false,partial:false,completedOK:true,self:false}}))

 // Screenless devices (Bear Speaker & Earphones) remain open under independent sound quota!
 const resBear=hub.exchange(bear,{active:true,id:'a000000000000003',action:{type:'listen',deck:'earth'}})
 const resAudio=hub.exchange(earphones,{active:true,id:'a000000000000004',action:{type:'listen',deck:'decimal'}})
 assert.ok(resBear.view.people[0].listens.some(l=>l.device==='bear'&&l.deck==='earth'))
 assert.ok(resAudio.view.people[0].listens.some(l=>l.device==='audio'&&l.deck==='decimal'))
})

test('v12: SAIL Commons 共创方法与班级过审作品一键转手表卡组',async()=>{
 const {setup:setupShelf,details,shareLink}=await import('../../docs/commons.js')
 const {recipeToWatchDeck}=await import('../../docs/variants.js')
 const {extractWatchDeck}=await import('../../docs/watch-deck.js')
 const {watch,hub,link,send}=setup()
 const tablet=link('student','tablet')
 const state=structuredClone(hub.exchange(tablet,{}).view)
 setupShelf(state)
 const student=state.people[0]
 const recipeItem=state.shelf[0]
 const html=details(state,student,recipeItem)
 assert.match(html,/shelfWatch:/)
 assert.match(shareLink(state,recipeItem),/#method=/)

 const deckFromShelf=recipeToWatchDeck(recipeItem,student)
 assert.ok(deckFromShelf&&deckFromShelf.cards.length>=3)
 send(tablet,{type:'pushWatchDeck',title:deckFromShelf.title,cards:deckFromShelf.cards})
 const pulled=watch({dial:1,wantDeck:1})
 assert.equal(pulled.cdeck.v,deckFromShelf.version)

 const approvedProject={title:'环保快问快答',theme:'ocean',icon:'🌍',lines:['page|main|环保','ask|protect the Earth|保护地球|Unit 6 核心短语','ask|save energy|节约能源|随手关灯']}
 const artDeck=extractWatchDeck(approvedProject)
 assert.equal(artDeck.cards.length,2)
})

test('v13: 教师端 AI 分层靶向推表（千人千面免做已熟题）与自定义卡组错题回流错题本',async()=>{
 const {entries}=await import('../../docs/mistake-book.js')
 const {weeklyDigest}=await import('../../docs/digest.js')
 const {hasMathVariant}=await import('../../docs/variants.js')
 const {watch,hub,link,send}=setup()
 const teacher=link('teacher')
 const parent=link('parent')
 const tablet=link('student','tablet')
 const bear=link('student','bear')

 // Teacher runs 1-click AI differentiated personalized push across the whole class
 const afterPush=send(teacher,{type:'tcPushPersonalized'})
 const tiers=new Set(afterPush.people.map(p=>p.watchDeck?.tier))
 assert.ok(afterPush.people.every(p=>p.watchDeck?.fromTeacher&&p.watchDeck?.cards?.length>=2))
 assert.ok(tiers.size>=2,'class naturally differentiates into multiple personalized tiers')

 // Paired Watch pulls its personalized deck, misses card 0, and triggers custom teachDone!
 const pulled=watch({dial:1,wantDeck:1})
 assert.ok(pulled.cdeck.cards.length>=2)
 const missedCard=pulled.cdeck.cards[0]
 assert.equal(watch({dial:1,id:'c300000000000001',action:{type:'customAttempt',deckVer:pulled.cdeck.v,index:0,ok:false}}).accepted,true)
 assert.equal(watch({dial:1,id:'c300000000000002',action:{type:'teachDone',deck:'custom',row:0}}).accepted,true)

 // Verify missed custom watch card automatically flows back into Tablet Mistake Book with available=true!
 const studentAfter=hub.exchange(tablet,{}).view.people[0]
 const bookItems=entries(studentAfter)
 const customWrong=bookItems.find(x=>x.deck==='custom'&&x.row[0]===missedCard[0])
 assert.ok(customWrong&&customWrong.available===true&&customWrong.stage===0,'missed custom card is available for tablet remediation')
 assert.ok(hasMathVariant('[变式] 3.2 × 0.4'),'variant-prefixed math card supports further variant generation')

 // Verify custom teachDone appears in Parent Portal & screenless listenCount appears in Weekly Digest
 hub.exchange(bear,{active:true,id:'c300000000000003',action:{type:'listen',deck:'earth'}})
 const parentView=hub.exchange(parent,{}).view.people[0]
 assert.equal(parentView.teachLogs[0].deck,'custom')
 assert.equal(parentView.teachLogs[0].label,missedCard[0])
 const digest=weeklyDigest(parentView)
 assert.ok(digest.listenCount>=1)
})

test('v14: 亲子讲解防连点重复记分与班级课表同步到学生课程表视图',async()=>{
 const {weekly}=await import('../../docs/timetable.js')
 const {sampleTimetable}=await import('../../docs/campus.js')
 const {watch,hub,link,send}=setup()
 const teacher=link('teacher')
 const parent=link('parent')
 const tablet=link('student','tablet')

 const ver=watch().version
 assert.equal(watch({dial:1,version:ver,id:'d400000000000001',action:{type:'teachDone',deck:'earth',row:0}}).accepted,true)
 const ptsBefore=hub.exchange(parent,{}).view.people[0].sailPoints.total
 // Rapid second tap on same card within 60s must not duplicate teachLogs or double-award +10 points
 assert.equal(watch({dial:1,version:ver,id:'d400000000000002',action:{type:'teachDone',deck:'earth',row:0}}).accepted,true)
 const pAfter=hub.exchange(parent,{}).view.people[0]
 assert.equal(pAfter.teachLogs.length,1)
 assert.equal(pAfter.sailPoints.total,ptsBefore)

 // Teacher pushes class timetable -> Student weekly timetable renders synced class lessons
 send(teacher,{type:'tcSchedule',text:sampleTimetable})
 const stState=hub.exchange(tablet,{}).view
 const sheetHtml=weekly(stState.people[0],false,0,stState.schedule)
 assert.match(sheetHtml,/老师已同步课表/)
 assert.match(sheetHtml,/08:10–08:50/)
})
