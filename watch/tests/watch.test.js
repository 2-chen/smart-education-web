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
