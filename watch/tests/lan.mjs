import assert from 'node:assert/strict'
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {readFile} from 'node:fs/promises'
const server=fork('watch/connect.mjs',{env:{...process.env,SAIL_TEST:'1'}})
try{
 const [adminUrl]=await once(server,'message')
 const {origin,hash}=new URL(adminUrl)
 const post=async (url,data,key='')=>{
  const result=await fetch(url+'/sync',{method:'POST',headers:{origin:url,'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify(data)})
  assert.equal(result.status,200)
  return result.json()
 }
 const admin=data=>post(origin,data,hash.slice(1))
 assert.match(await (await fetch(adminUrl)).text(),/选择 USB 串口并烧录/)
 assert.equal((await fetch(origin+'/watch/available')).status,200)
 for(const [path,file] of [['esptool.js','vendor/esptool.js'],['usb.bin','windows/SAIL-USB.bin']]){
   const res=await fetch(origin+'/watch/'+path)
   assert.equal(res.status,200)
   assert.deepEqual(Buffer.from(await res.arrayBuffer()),await readFile('watch/'+file))
 }
 const config=await admin({})
 await admin({op:'network',address:config.interfaces[0]})
 const {address}=await admin({op:'issue',role:'student',device:'watch'})
 const lan=new URL(address)
 const data=await post(lan.origin,{ticket:lan.hash.slice(6),watch:1,active:false,dial:1})
 assert.equal(data.watch,1)
 assert.equal(data.progress.length,4)
 assert.ok(data.date>20000000)
 assert.equal((await fetch(lan.origin+'/watch/usb.bin')).status,404)
 assert.equal(data.sprint.length,3)
 const choice={watch:1,version:data.version,id:'fedcba9876543210',action:{type:'attempt',deck:'decimal',mode:'times',row:0,self:false,answer:'14.4',ok:false}}
 for(let i=0;i<2;i++)assert.equal((await post(lan.origin,choice,data.token)).accepted,true)
 const listening={watch:1,version:data.version,id:'fedcba9876543211',action:{type:'attempt',deck:'earth',mode:'listen',row:0,self:false,answer:'烟',ok:true}}
 assert.equal((await post(lan.origin,listening,data.token)).accepted,true)
 const parent=new URL((await admin({op:'issue',role:'parent'})).address)
 const summary=await post(parent.origin,{ticket:parent.hash.slice(6)})
 const logs=summary.view.people[0].logs
 assert.equal(logs.at(-2).mode,'times')
 assert.equal(logs.at(-2).ok,false)
 assert.equal(logs.at(-1).mode,'listen')
 assert.equal(logs.at(-1).ok,true)
 console.log('PASS: v2 sprint, two choice modes, parent sync')
 const record=await post(lan.origin,{watch:1,version:data.version,id:'abcdef0123456789',action:{type:'attempt',deck:'earth',mode:'meaning',row:data.next[0][0],self:true,ok:true}},data.token)
 assert.equal(record.accepted,true)
 assert.equal((await admin({})).clients[0].online,true)
 console.log('PASS: browser flasher, local-only firmware, LAN watch join, grade, online roster')
}finally{server.kill()}
